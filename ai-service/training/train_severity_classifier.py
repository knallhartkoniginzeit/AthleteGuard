"""
train_severity_classifier.py
────────────────────────────
Trains a Random Forest classifier to predict injury severity from
movement quality metrics. Uses Intel Extension for scikit-learn
(oneAPI-accelerated) for faster training.

Classes: 0=severe, 1=moderate, 2=mild
"""

import os, sys, json
import numpy as np
import pandas as pd
import joblib
from datetime import datetime
from sklearn.model_selection import train_test_split, StratifiedKFold, cross_val_score
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix, f1_score

# ── Intel oneAPI acceleration ─────────────────────────────────────────────────
try:
    from sklearnex import patch_sklearn
    patch_sklearn()
    print("[Intel] ✅ scikit-learn patched with Intel oneAPI acceleration (sklearnex)")
except ImportError:
    print("[Intel] ⚠️  sklearnex not available — using standard sklearn")

MODELS_DIR = os.path.join(os.path.dirname(__file__), '..', 'models')
os.makedirs(MODELS_DIR, exist_ok=True)

FEATURE_COLS = [
    'mobility_percentage', 'symmetry_score', 'stability_score',
    'balance_score', 'rom_percentage', 'pain_level_normalized'
]
SEVERITY_LABELS = {0: 'severe', 1: 'moderate', 2: 'mild'}
N_SAMPLES = 5000
RANDOM_STATE = 42


def generate_synthetic_data(n: int = N_SAMPLES) -> pd.DataFrame:
    rng = np.random.default_rng(RANDOM_STATE)
    rows = []

    for _ in range(n // 3):
        # Mild cases: good mobility, low pain
        rows.append({
            'mobility_percentage': rng.uniform(70, 100),
            'symmetry_score':      rng.uniform(75, 100),
            'stability_score':     rng.uniform(70, 100),
            'balance_score':       rng.uniform(72, 100),
            'rom_percentage':      rng.uniform(72, 100),
            'pain_level_normalized': rng.uniform(0, 0.30),
            'severity': 2,  # mild
        })

    for _ in range(n // 3):
        # Moderate cases
        rows.append({
            'mobility_percentage': rng.uniform(40, 69),
            'symmetry_score':      rng.uniform(50, 74),
            'stability_score':     rng.uniform(45, 70),
            'balance_score':       rng.uniform(45, 72),
            'rom_percentage':      rng.uniform(42, 70),
            'pain_level_normalized': rng.uniform(0.30, 0.60),
            'severity': 1,  # moderate
        })

    for _ in range(n // 3):
        # Severe cases: poor mobility, high pain
        rows.append({
            'mobility_percentage': rng.uniform(0, 39),
            'symmetry_score':      rng.uniform(0, 49),
            'stability_score':     rng.uniform(0, 45),
            'balance_score':       rng.uniform(0, 45),
            'rom_percentage':      rng.uniform(0, 42),
            'pain_level_normalized': rng.uniform(0.60, 1.0),
            'severity': 0,  # severe
        })

    df = pd.DataFrame(rows)
    # Add Gaussian noise for realism
    for col in FEATURE_COLS:
        df[col] += rng.normal(0, 2.5, size=len(df))
        df[col] = df[col].clip(0, 100 if 'pain' not in col else 1.0)

    return df.sample(frac=1, random_state=RANDOM_STATE).reset_index(drop=True)


def train():
    print("\n" + "="*60)
    print("  MODEL 1: SEVERITY CLASSIFIER")
    print("="*60)

    df = generate_synthetic_data()
    print(f"  Dataset: {len(df)} samples | Class dist: {dict(df['severity'].value_counts().sort_index())}")

    X = df[FEATURE_COLS].values
    y = df['severity'].values

    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)

    X_train, X_test, y_train, y_test = train_test_split(
        X_scaled, y, test_size=0.20, random_state=RANDOM_STATE, stratify=y
    )

    clf = RandomForestClassifier(
        n_estimators=200, max_depth=10, min_samples_split=4,
        random_state=RANDOM_STATE, n_jobs=-1
    )

    # Cross-validation
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=RANDOM_STATE)
    cv_scores = cross_val_score(clf, X_train, y_train, cv=cv, scoring='f1_macro')
    print(f"  5-Fold CV F1 (macro): {cv_scores.mean():.4f} ± {cv_scores.std():.4f}")

    clf.fit(X_train, y_train)
    y_pred = clf.predict(X_test)

    acc = accuracy_score(y_test, y_pred)
    f1  = f1_score(y_test, y_pred, average='macro')
    print(f"  Test Accuracy : {acc:.4f} ({acc*100:.2f}%)")
    print(f"  Test F1 Macro : {f1:.4f}")
    print("\n  Classification Report:")
    print(classification_report(y_test, y_pred, target_names=['severe','moderate','mild']))

    # Save
    joblib.dump(clf, os.path.join(MODELS_DIR, 'severity_classifier.pkl'))
    joblib.dump(scaler, os.path.join(MODELS_DIR, 'severity_scaler.pkl'))
    print(f"  [✓] Saved severity_classifier.pkl + severity_scaler.pkl")

    return {
        'model': 'severity_classifier',
        'algorithm': 'RandomForestClassifier',
        'n_samples': len(df),
        'accuracy': round(acc, 4),
        'f1_macro': round(f1, 4),
        'features': FEATURE_COLS,
        'classes': SEVERITY_LABELS,
        'trained_at': datetime.utcnow().isoformat(),
    }


if __name__ == '__main__':
    metrics = train()
    print(json.dumps(metrics, indent=2))
