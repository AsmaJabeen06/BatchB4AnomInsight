
import os
import glob
import joblib
import pandas as pd

from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    confusion_matrix,
    classification_report
)
from sklearn.preprocessing import LabelEncoder

DATASET_DIR = "datasets/CIC-IDS2017"
MODEL_DIR = "models"

os.makedirs(MODEL_DIR, exist_ok=True)

files = glob.glob(os.path.join(DATASET_DIR, "*.csv"))

if not files:
    raise FileNotFoundError(
        "No CIC-IDS2017 CSV files found in datasets/CIC-IDS2017"
    )

print("Loading CIC-IDS2017 dataset...")

frames = []

for file in files:
    df = pd.read_csv(file, low_memory=False)
    df.columns = df.columns.str.strip()
    frames.append(df)

data = pd.concat(frames, ignore_index=True)

data.columns = data.columns.str.strip()

if "Label" not in data.columns:
    raise ValueError("Dataset must contain a Label column.")

data.replace([float("inf"), float("-inf")], pd.NA, inplace=True)
data.dropna(subset=["Label"], inplace=True)

# Remove non-feature columns
drop_columns = [
    col for col in ["Label", "Flow ID", "Source IP",
                    "Destination IP", "Timestamp"]
    if col in data.columns
]

X = data.drop(columns=drop_columns)
y = data["Label"].astype(str).str.strip()

# Keep numeric features
X = X.select_dtypes(include=["number"])
X = X.fillna(0)

# Binary classification: BENIGN vs ATTACK
y = y.apply(lambda value: "Normal" if value.upper() == "BENIGN" else "Attack")

if X.empty or y.nunique() < 2:
    raise ValueError("Insufficient features or classes for training.")

# Sample for manageable local training
if len(data) > 200000:
    sampled = data.sample(n=200000, random_state=42)
    X = sampled[ X.columns ]
    y = sampled["Label"].astype(str).str.strip()
    y = y.apply(
        lambda value: "Normal" if value.upper() == "BENIGN" else "Attack"
    )

X_train, X_test, y_train, y_test = train_test_split(
    X, y,
    test_size=0.20,
    random_state=42,
    stratify=y
)

print("Training Random Forest...")

model = RandomForestClassifier(
    n_estimators=100,
    random_state=42,
    class_weight="balanced",
    n_jobs=-1
)

model.fit(X_train, y_train)

predictions = model.predict(X_test)

accuracy = accuracy_score(y_test, predictions)
precision = precision_score(
    y_test, predictions, pos_label="Attack", zero_division=0
)
recall = recall_score(
    y_test, predictions, pos_label="Attack", zero_division=0
)
f1 = f1_score(
    y_test, predictions, pos_label="Attack", zero_division=0
)

print("\nRANDOM FOREST EVALUATION")
print("Accuracy:", round(accuracy * 100, 2), "%")
print("Precision:", round(precision * 100, 2), "%")
print("Recall:", round(recall * 100, 2), "%")
print("F1 Score:", round(f1 * 100, 2), "%")

print("\nConfusion Matrix:")
print(confusion_matrix(y_test, predictions, labels=["Normal", "Attack"]))

print("\nClassification Report:")
print(classification_report(y_test, predictions, zero_division=0))

joblib.dump(
    {
        "model": model,
        "features": list(X.columns),
        "classes": list(model.classes_),
        "metrics": {
            "accuracy": accuracy,
            "precision": precision,
            "recall": recall,
            "f1_score": f1
        }
    },
    os.path.join(MODEL_DIR, "random_forest_model.joblib")
)

print("\nModel saved successfully!")
