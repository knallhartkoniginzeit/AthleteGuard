"""
train_reinjury_risk.py
──────────────────────
Trains a Random Forest classifier to predict re-injury risk
based on trend metrics from the last 7 assessment sessions.

Classes: 0=low, 1=medium, 2=high
"""

import os, json
import numpy as np
import pandas as pd
import joblib
from datetime import datetime
from sklearn.model_selection import train_test_split, cross_val_score, StratifiedKFold
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import accuracy_score, classification_report, f1_score

try:
    from sklearnex import patch_sklearn
    patch_sklearn()
    print("[Intel] ✅ sklearnex acceleration active")
except ImportError:
    print("[Intel] ⚠️  sklearnex not available")

MODELS_DIR = os.path.join(os.path.dirname(__file__), '..', 'models')
os.makedirs(MODELS_DIR, exist_ok=True)

FEATURE_COLS = [
    'mobility_trend', 'symmetry_trend', 'stability_variance',
    'compliance_last_7_days', 'pain_trend', 'days_since_injury',
    'previous_reinjury_count'
]
RISK_LABELS = {0: 'low', 1: 'medium', 2: 'high'}
N_SAMPLES = 3000
RANDOM_STATE = 42


def generate_data(n: int = N_SAMPLES) -> pd.DataFrame:
    rng = np.random.default_rng(RANDOM_STATE)
    rows = []

    for _ in range(n // 3):
        # LOW RISK: positive trends, good compliance, stable
        rows.append({
            'mobility_trend':         rng.uniform(0.5, 3.0),   # improving
            'symmetry_trend':         rng.uniform(0.3, 2.0),   # improving
            'stability_variance':     rng.uniform(0, 3.0),     # stable
            'compliance_last_7_days': rng.uniform(0.75, 1.0),  # high
            'pain_trend':             rng.uniform(-2.0, -0.1), # decreasing pain
            'days_since_injury':      int(rng.integers(60, 365)),
            'previous_reinjury_count': int(rng.integers(0, 1)),
            'risk_level': 0,
        })

    for _ in range(n // 3):
        # MEDIUM RISK: mixed signals
        rows.append({
            'mobility_trend':         rng.uniform(-0.5, 1.0),
            'symmetry_trend':         rng.uniform(-0.3, 0.8),
            'stability_variance':     rng.uniform(3.0, 7.0),   # somewhat unstable
            'compliance_last_7_days': rng.uniform(0.45, 0.75),
            'pain_trend':             rng.uniform(-0.5, 1.0),
            'days_since_injury':      int(rng.integers(20, 90)),
            'previous_reinjury_count': int(rng.integers(0, 2)),
            'risk_level': 1,
        })

    for _ in range(n // 3):
        # HIGH RISK: worsening trends, poor compliance, instability
        rows.append({
            'mobility_trend':         rng.uniform(-3.0, -0.5), # declining
            'symmetry_trend':         rng.uniform(-2.5, -0.3), # worsening asymmetry
            'stability_variance':     rng.uniform(7.0, 20.0),  # highly unstable
            'compliance_last_7_days': rng.uniform(0, 0.45),    # poor
            'pain_trend':             rng.uniform(0.5, 3.0),   # increasing pain
            'days_since_injury':      int(rng.integers(5, 45)),
            'previous_reinjury_count': int(rng.integers(1, 4)),
            'risk_level': 2,
        })

    df = pd.DataFrame(rows)
    # Add noise
    for col in FEATURE_COLS[:-1]:  # skip previous_reinjury_count
        df[col] += rng.normal(0, 0.1, size=len(df))
    return df.sample(frac=1, random_state=RANDOM_STATE).reset_index(drop=True)


def train():
    print("\n" + "="*60)
    print("  MODEL 5: RE-INJURY RISK CLASSIFIER")
    print("="*60)

    df = generate_data()
    print(f"  Dataset: {len(df)} | Class dist: {dict(df['risk_level'].value_counts().sort_index())}")

    X = df[FEATURE_COLS].values
    y = df['risk_level'].values

    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)

    X_train, X_test, y_train, y_test = train_test_split(
        X_scaled, y, test_size=0.20, random_state=RANDOM_STATE, stratify=y
    )

    clf = RandomForestClassifier(
        n_estimators=200, max_depth=10, min_samples_split=4,
        random_state=RANDOM_STATE, n_jobs=-1
    )

    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=RANDOM_STATE)
    cv_scores = cross_val_score(clf, X_train, y_train, cv=cv, scoring='f1_macro')
    print(f"  5-Fold CV F1: {cv_scores.mean():.4f} ± {cv_scores.std():.4f}")

    clf.fit(X_train, y_train)
    y_pred = clf.predict(X_test)

    acc = accuracy_score(y_test, y_pred)
    f1  = f1_score(y_test, y_pred, average='macro')
    print(f"  Test Accuracy : {acc:.4f} ({acc*100:.2f}%)")
    print(f"  Test F1 Macro : {f1:.4f}")
    print(classification_report(y_test, y_pred, target_names=['low','medium','high']))

    joblib.dump(clf, os.path.join(MODELS_DIR, 'reinjury_risk_classifier.pkl'))
    joblib.dump(scaler, os.path.join(MODELS_DIR, 'reinjury_risk_scaler.pkl'))
    print("  [✓] Saved reinjury_risk_classifier.pkl + reinjury_risk_scaler.pkl")

    importances = dict(zip(FEATURE_COLS, clf.feature_importances_.tolist()))
    print("  Feature importances:", {k: round(v, 4) for k, v in importances.items()})

    return {
        'model': 'reinjury_risk_classifier',
        'algorithm': 'RandomForestClassifier',
        'n_samples': len(df),
        'accuracy': round(acc, 4),
        'f1_macro': round(f1, 4),
        'features': FEATURE_COLS,
        'classes': RISK_LABELS,
        'feature_importances': {k: round(v, 4) for k, v in importances.items()},
        'trained_at': datetime.utcnow().isoformat(),
    }


if __name__ == '__main__':
    metrics = train()
    print(json.dumps(metrics, indent=2))
