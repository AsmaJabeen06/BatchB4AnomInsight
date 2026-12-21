import csv
import io
import ipaddress
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sklearn.ensemble import IsolationForest, RandomForestClassifier
from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler
import pandas as pd

app = FastAPI(title="AnomInsight API", version="1.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

# Sample summary is retained until real dashboard aggregation is connected.
@app.get("/api/health")
def health():
    return {
        "status": "online",
        "service": "AnomInsight API",
        "mode": "demo/upload"
    }


@app.get("/api/summary")
def summary():
    return {
        "total_events": 19787,
        "active_alerts": 427,
        "threats_detected": 125,
        "threats_blocked": 40,
        "detection_accuracy": None,
        "traffic_volume": "145.9K",
        "data_mode": "sample"
    }


def parse_csv(raw):
    try:
        content = raw.decode("utf-8-sig")
    except UnicodeDecodeError:
        raise HTTPException(400, "CSV must use UTF-8 encoding.")

    lines = [line for line in content.splitlines() if line.strip()]
    if len(lines) < 2:
        raise HTTPException(400, "CSV must contain a header and data rows.")

    try:
        dialect = csv.Sniffer().sniff(
            "\n".join(lines[:10]), delimiters=",;\t|"
        )
        reader = csv.DictReader(io.StringIO("\n".join(lines)), dialect=dialect)
        if not reader.fieldnames:
            raise ValueError("Missing CSV header")

        headers = [str(h).strip().lower() for h in reader.fieldnames]
        if any(not h for h in headers) or len(set(headers)) != len(headers):
            raise ValueError("Headers must be non-empty and unique.")

        rows = []
        for row in reader:
            cleaned = {
                str(k).strip().lower(): (v.strip() if isinstance(v, str) else v)
                for k, v in row.items() if k is not None
            }
            if any(v not in (None, "") for v in cleaned.values()):
                rows.append(cleaned)

        if not rows:
            raise ValueError("No data rows found.")

        return headers, rows

    except Exception as exc:
        raise HTTPException(400, f"CSV parsing failed: {str(exc)}")


def first_available(row, names, default=0):
    for name in names:
        if name in row and row[name] not in (None, ""):
            return row[name]
    return default


def make_features(rows):
    features = []

    for row in rows:
        try:
            src_port = float(first_available(row, ["src_port", "id.orig_p", "sport"]))
            dst_port = float(first_available(row, ["dst_port", "id.resp_p", "dport"]))
            duration = float(first_available(row, ["duration", "flow_duration"]))
            sent = float(first_available(row, ["bytes_sent", "orig_bytes", "bytes"]))
            received = float(first_available(row, ["bytes_received", "resp_bytes"]))
            packets = float(first_available(row, ["packets", "orig_pkts", "packet_count"]))

            protocol = str(first_available(
                row, ["protocol", "proto", "service"], "OTHER"
            )).upper()

            protocol_code = {
                "TCP": 1, "UDP": 2, "ICMP": 3,
                "HTTP": 4, "DNS": 5, "OTHER": 0
            }.get(protocol, 0)

            total_bytes = sent + received

            features.append({
                "src_port": src_port,
                "dst_port": dst_port,
                "duration": duration,
                "bytes_sent": sent,
                "bytes_received": received,
                "packets": packets,
                "total_bytes": total_bytes,
                "protocol_code": protocol_code,
                "bytes_per_packet": total_bytes / max(packets, 1),
                "packets_per_second": packets / max(duration, 0.001)
            })

        except (ValueError, TypeError):
            raise HTTPException(
                400, "Invalid numeric network field. Check ports, duration, bytes and packets."
            )

    return pd.DataFrame(features).replace(
        [float("inf"), float("-inf")], 0
    ).fillna(0)


@app.post("/api/logs/upload")
async def upload_logs(file: UploadFile = File(...)):
    if not file.filename.lower().endswith(".csv"):
        raise HTTPException(400, "Please upload a CSV file.")

    raw = await file.read()

    if len(raw) > 10 * 1024 * 1024:
        raise HTTPException(413, "Maximum upload size is 10 MB.")

    headers, rows = parse_csv(raw)

    return {
        "status": "success",
        "filename": file.filename,
        "rows_received": len(rows),
        "columns_count": len(headers),
        "columns": headers,
        "preview": rows[:10],
        "data_mode": "uploaded_csv",
        "ml_status": "not_run",
        "note": "CSV parsed successfully."
    }


@app.post("/api/logs/analyze")
async def analyze_logs(file: UploadFile = File(...)):
    if not file.filename.lower().endswith(".csv"):
        raise HTTPException(400, "Please upload a CSV file.")

    raw = await file.read()

    if len(raw) > 10 * 1024 * 1024:
        raise HTTPException(413, "Maximum upload size is 10 MB.")

    headers, rows = parse_csv(raw)

    if len(rows) < 3:
        raise HTTPException(
            400, "At least 3 records are required for anomaly detection and clustering."
        )

    df = make_features(rows)

    scaler = StandardScaler()
    X = scaler.fit_transform(df)

    # 1. Isolation Forest anomaly detection
    contamination = min(0.20, max(0.05, 1 / len(rows)))
    isolation = IsolationForest(
        n_estimators=100,
        contamination=contamination,
        random_state=42
    )
    anomaly_labels = isolation.fit_predict(X)
    anomaly_scores = isolation.decision_function(X)

    # 2. K-Means traffic clustering
    cluster_count = min(3, len(rows))
    kmeans = KMeans(
        n_clusters=cluster_count,
        random_state=42,
        n_init=10
    )
    clusters = kmeans.fit_predict(X)

    # 3. Random Forest, only when genuine labels are provided
    label_column = next(
        (h for h in ["label", "class", "attack_type", "category"]
         if h in headers),
        None
    )

    rf_result = {
        "status": "not_run",
        "reason": "A labelled training dataset is required."
    }

    if label_column:
        labels = [
            str(row.get(label_column, "")).strip()
            for row in rows
        ]

        if len(set(labels)) >= 2 and all(labels):
            rf = RandomForestClassifier(
                n_estimators=100,
                random_state=42,
                class_weight="balanced"
            )
            rf.fit(X, labels)
            predictions = rf.predict(X)

            rf_result = {
                "status": "trained",
                "predictions": predictions.tolist(),
                "note": "Predictions are on the training records; they are not independent test results."
            }

    # Build event-level results
    results = []

    for i, row in enumerate(rows):
        is_anomaly = int(anomaly_labels[i]) == -1
        score = round(float(anomaly_scores[i]), 4)

        results.append({
            "event_id": f"ANM-{i + 1:04d}",
            "timestamp": row.get("timestamp", "Not provided"),
            "src_ip": row.get("src_ip", row.get("id.orig_h", "Unknown")),
            "dst_ip": row.get("dst_ip", row.get("id.resp_h", "Unknown")),
            "protocol": row.get("protocol", row.get("proto", "Unknown")),
            "anomaly": is_anomaly,
            "detection": "Suspicious" if is_anomaly else "Normal",
            "anomaly_score": score,
            "cluster": int(clusters[i]),
            "risk": (
                "High" if is_anomaly and score < -0.15
                else "Medium" if is_anomaly
                else "Low"
            )
        })

    return {
        "status": "success",
        "filename": file.filename,
        "data_mode": "uploaded_csv",
        "ml_status": "completed",
        "total_events": len(rows),
        "anomalies_detected": sum(r["anomaly"] for r in results),
        "normal_events": sum(not r["anomaly"] for r in results),
        "anomaly_detection": "Isolation Forest",
        "clustering": "K-Means",
        "classification": rf_result,
        "features_used": list(df.columns),
        "results": results,
        "note": "Anomaly and clustering results are generated from the uploaded records. Validate models with representative labelled data before operational use."
    }