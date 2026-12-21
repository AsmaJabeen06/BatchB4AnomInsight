# AnomInsight — reconstructed dashboard

A React dashboard reconstruction based on the screenshots supplied by the project team. It recreates the dark navy SOC interface and the ten visible application sections: Dashboard, Traffic, Logs, Alerts, Analytics, Threats, Geo Intel, Rules, Reports and About.

> **Important accuracy note:** this is newly written reconstruction code, not recovered original source code. The screenshots do not contain the original React components, CSS, API implementation, trained model files, or production data. KPI values and chart data visible in the screenshots are represented with sample/demo data so the UI can render in the same style. Do not describe the demo values as fresh experimental results or live Security Onion output.

## Project structure

```text
AnomInsight_Recreated/
├── frontend/                 # React + Vite dashboard
│   ├── index.html
│   ├── package.json
│   └── src/
│       ├── main.jsx           # Pages, charts, tables and interactions
│       └── style.css          # Dark navy responsive UI
├── backend/
│   ├── main.py                # FastAPI health, summary and CSV upload API
│   └── requirements.txt
├── data/                      # Put approved, sanitized sample logs here
├── docs/                      # Add project report, PPT and diagrams here
└── README.md
```

## Run the frontend

Install Node.js 18+ and run:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`). To create a production build:

```bash
npm run build
```

## Run the backend

Use Python 3.10+:

```bash
cd backend
python -m venv .venv
# Windows: .venv\\Scripts\\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

API endpoints:

- `GET http://localhost:8000/api/health`
- `GET http://localhost:8000/api/summary`
- `POST http://localhost:8000/api/logs/upload` (multipart form field: `file`; CSV/TXT only)

The frontend currently renders screenshot-matched sample values locally. The API upload endpoint validates and previews CSV content; it does not yet run the complete Isolation Forest / Random Forest / K-Means pipeline or connect to Elasticsearch.

## To connect real Security Onion data

1. Export sanitized Zeek `conn.log` and Suricata `eve.json` data from an authorized lab sensor.
2. Define and document a normalized schema (timestamp, src_ip, dst_ip, src_port, dst_port, proto, duration, orig_bytes, resp_bytes, event_type, signature, severity).
3. Add a secure Elasticsearch integration on the backend; never put Elasticsearch credentials in frontend code.
4. Build and validate feature extraction against your actual data.
5. Train and evaluate models using a documented train/test split and save the fitted model artifacts.
6. Replace the sample arrays in `frontend/src/main.jsx` with API responses.
7. Update charts and KPI cards only from measured outputs. Record dataset provenance, label definitions, test-set size and metrics.

## Security and academic integrity

- Never commit passwords, API keys, private tokens, real personal data, or confidential packet captures.
- Do not upload raw network logs unless your guide/institution has approved them. Prefer sanitized samples.
- The screenshot's displayed figures are copied as visual reference values; this repository does not independently verify those experiments.
- Add your actual project report, approved PPT, architecture/UML diagrams and tested ML source code under `docs/`, `data/` and suitable backend modules before calling the repository complete.

## Suggested GitHub push

```bash
git init
git add .
git commit -m "Add AnomInsight dashboard reconstruction"
git branch -M main
git remote add origin https://github.com/<your-username>/AnomInsight.git
git push -u origin main
```
