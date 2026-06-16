"""
train_recovery_predictor.py
────────────────────────────
Trains an XGBoost regressor to predict recovery percentage (0–100%)
based on injury characteristics, athlete profile, and current metrics.
"""

import os, json
import numpy as np
import pandas as pd
import joblib
from datetime import datetime
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder, StandardScaler
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
import xgboost as xgb

MODELS_DIR = os.path.join(os.path.dirname(__file__), '..', 'models')
os.makedirs(MODELS_DIR, exist_ok=True)

INJURY_TYPES = [
    'ACL Tear', 'Meniscus Tear', 'Hamstring Strain', 'Quadriceps Strain',
    'Rotator Cuff Injury', 'Shoulder Impingement', 'Frozen Shoulder',
    'Ankle Sprain', 'Achilles Tendinitis', 'Tennis Elbow', "Golfer's Elbow"
]

RECOVERY_TIMELINES = {
    'ACL Tear': (180, 365), 'Meniscus Tear': (90, 180), 'Hamstring Strain': (14, 90),
    'Quadriceps Strain': (14, 60), 'Rotator Cuff Injury': (90, 270),
    'Shoulder Impingement': (30, 120), 'Frozen Shoulder': (90, 360),
    'Ankle Sprain': (7, 60), 'Achilles Tendinitis': (30, 180),
    'Tennis Elbow': (30, 180), "Golfer's Elbow": (30, 180),
}

SEVERITY_MAP = {'mild': 0, 'moderate': 1, 'severe': 2}
N_SAMPLES = 8000
RANDOM_STATE = 42


def recovery_curve(days: float, max_days: float, compliance: float, severity_factor: float) -> float:
    """Asymptotic recovery curve: starts slow, accelerates, plateaus near 100%."""
    raw = 1 - np.exp(-3.0 * compliance * severity_factor * days / max_days)
    noise = np.random.normal(0, 0.04)
    return float(np.clip(raw * 100 + noise * 100, 0, 99))


def generate_synthetic_data(n: int = N_SAMPLES) -> pd.DataFrame:
    rng = np.random.default_rng(RANDOM_STATE)
    rows = []

    for _ in range(n):
        injury_type = rng.choice(INJURY_TYPES)
        severity    = rng.choice(['mild', 'moderate', 'severe'], p=[0.4, 0.4, 0.2])
        min_d, max_d = RECOVERY_TIMELINES[injury_type]
        days = int(rng.integers(0, max_d))
        compliance = float(rng.uniform(0.3, 1.0))
        age = int(rng.integers(16, 55))
        sport = rng.choice(['Football', 'Basketball', 'Tennis', 'Running', 'Swimming', 'Cycling', 'Gymnastics'])

        sev_factor = {'mild': 1.0, 'moderate': 0.65, 'severe': 0.35}[severity]
        age_factor = 1.0 - max(0, (age - 30)) * 0.005

        recovery_pct = recovery_curve(days, max_d, compliance, sev_factor * age_factor)

        mobility_pct = float(np.clip(recovery_pct * rng.uniform(0.85, 1.05) + rng.normal(0, 5), 0, 100))
        pain         = float(np.clip(10 - recovery_pct / 12 + rng.normal(0, 0.8), 0, 10))
        strength     = float(np.clip(recovery_pct * rng.uniform(0.80, 1.0) + rng.normal(0, 4), 0, 100))

        rows.append({
            'days_since_injury':       days,
            'age':                     age,
            'severity_encoded':        SEVERITY_MAP[severity],
            'injury_type':             injury_type,
            'current_mobility_pct':    mobility_pct,
            'current_pain_level':      pain,
            'current_strength_score':  strength,
            'exercise_compliance_rate': compliance,
            'recovery_percentage':     recovery_pct,
        })

    return pd.DataFrame(rows)


def encode_features(df: pd.DataFrame):
    le = LabelEncoder()
    le.fit(INJURY_TYPES)
    df = df.copy()

    # One-hot encode injury type
    for itype in INJURY_TYPES:
        safe = itype.replace(' ', '_').replace("'", '').replace('-', '_')
        df[f'injury_{safe}'] = (df['injury_type'] == itype).astype(int)

    feature_cols = (
        ['days_since_injury', 'age', 'severity_encoded',
         'current_mobility_pct', 'current_pain_level',
         'current_strength_score', 'exercise_compliance_rate']
        + [f'injury_{itype.replace(" ","_").replace("\'","").replace("-","_")}' for itype in INJURY_TYPES]
    )

    return df, feature_cols, le


def train():
    print("\n" + "="*60)
    print("  MODEL 2: RECOVERY PERCENTAGE PREDICTOR (XGBoost)")
    print("="*60)

    df = generate_synthetic_data()
    df, feature_cols, encoder = encode_features(df)
    print(f"  Dataset: {len(df)} samples | Features: {len(feature_cols)}")

    X = df[feature_cols].values
    y = df['recovery_percentage'].values

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.20, random_state=RANDOM_STATE
    )

    model = xgb.XGBRegressor(
        n_estimators=300, max_depth=6, learning_rate=0.05,
        subsample=0.8, colsample_bytree=0.8, random_state=RANDOM_STATE,
        n_jobs=-1, eval_metric='rmse', early_stopping_rounds=20,
    )

    model.fit(
        X_train, y_train,
        eval_set=[(X_test, y_test)],
        verbose=False,
    )

    y_pred = model.predict(X_test)
    mae  = mean_absolute_error(y_test, y_pred)
    rmse = np.sqrt(mean_squared_error(y_test, y_pred))
    r2   = r2_score(y_test, y_pred)

    print(f"  MAE  : {mae:.3f}%")
    print(f"  RMSE : {rmse:.3f}%")
    print(f"  R²   : {r2:.4f}")

    joblib.dump(model, os.path.join(MODELS_DIR, 'recovery_predictor.pkl'))
    joblib.dump({'encoder': encoder, 'feature_cols': feature_cols, 'injury_types': INJURY_TYPES},
                os.path.join(MODELS_DIR, 'recovery_encoder.pkl'))
    print("  [✓] Saved recovery_predictor.pkl + recovery_encoder.pkl")

    return {
        'model': 'recovery_predictor',
        'algorithm': 'XGBRegressor',
        'n_samples': len(df),
        'mae': round(mae, 3),
        'rmse': round(rmse, 3),
        'r2': round(r2, 4),
        'features': feature_cols,
        'trained_at': datetime.utcnow().isoformat(),
    }


if __name__ == '__main__':
    metrics = train()
    print(json.dumps(metrics, indent=2))
