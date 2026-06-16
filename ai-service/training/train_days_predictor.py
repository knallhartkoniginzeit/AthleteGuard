"""
train_days_predictor.py
────────────────────────
Trains an XGBoost regressor to predict days_to_full_recovery.
Uses evidence-based recovery timelines per injury type as priors.
"""

import os, json
import numpy as np
import pandas as pd
import joblib
from datetime import datetime
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
import xgboost as xgb

MODELS_DIR = os.path.join(os.path.dirname(__file__), '..', 'models')
os.makedirs(MODELS_DIR, exist_ok=True)

INJURY_TYPES = [
    'ACL Tear', 'Meniscus Tear', 'Hamstring Strain', 'Quadriceps Strain',
    'Rotator Cuff Injury', 'Shoulder Impingement', 'Frozen Shoulder',
    'Ankle Sprain', 'Achilles Tendinitis', 'Tennis Elbow', "Golfer's Elbow"
]

# Evidence-based baseline recovery timelines (min, max, mean) in days
RECOVERY_TIMELINES = {
    'ACL Tear':             (180, 365, 270),
    'Meniscus Tear':        (90,  180, 130),
    'Hamstring Strain':     (14,  90,  45),
    'Quadriceps Strain':    (14,  60,  35),
    'Rotator Cuff Injury':  (90,  270, 160),
    'Shoulder Impingement': (30,  120, 70),
    'Frozen Shoulder':      (90,  360, 200),
    'Ankle Sprain':         (7,   60,  28),
    'Achilles Tendinitis':  (30,  180, 90),
    'Tennis Elbow':         (30,  180, 90),
    "Golfer's Elbow":       (30,  180, 90),
}

SEVERITY_MULTIPLIER = {'mild': 0.65, 'moderate': 1.0, 'severe': 1.45}
SEVERITY_MAP = {'mild': 0, 'moderate': 1, 'severe': 2}
N_SAMPLES = 8000
RANDOM_STATE = 42


def generate_data(n: int = N_SAMPLES) -> pd.DataFrame:
    rng = np.random.default_rng(RANDOM_STATE)
    rows = []

    for _ in range(n):
        injury_type = rng.choice(INJURY_TYPES)
        severity    = rng.choice(['mild', 'moderate', 'severe'], p=[0.4, 0.4, 0.2])
        _, max_d, mean_d = RECOVERY_TIMELINES[injury_type]
        days_since  = int(rng.integers(0, max_d))

        compliance = float(rng.uniform(0.3, 1.0))
        age = int(rng.integers(16, 55))

        sev_mult = SEVERITY_MULTIPLIER[severity]
        age_penalty = max(0, (age - 30)) * 0.8
        compliance_bonus = (1 - compliance) * 30

        base_days = mean_d * sev_mult + age_penalty + compliance_bonus
        remaining = max(0, base_days - days_since)
        noise = float(rng.normal(0, base_days * 0.08))
        days_to_recovery = max(0, remaining + noise)

        mobility = float(np.clip(min(days_since / max_d, 1) * 90 * compliance + rng.normal(0, 5), 0, 100))
        pain     = float(np.clip(10 - mobility / 12 + rng.normal(0, 0.8), 0, 10))
        strength = float(np.clip(mobility * rng.uniform(0.85, 1.0) + rng.normal(0, 4), 0, 100))

        rows.append({
            'days_since_injury':        days_since,
            'age':                      age,
            'severity_encoded':         SEVERITY_MAP[severity],
            'injury_type':              injury_type,
            'current_mobility_pct':     mobility,
            'current_pain_level':       pain,
            'current_strength_score':   strength,
            'exercise_compliance_rate': compliance,
            'days_to_full_recovery':    days_to_recovery,
        })

    return pd.DataFrame(rows)


def train():
    print("\n" + "="*60)
    print("  MODEL 3: DAYS-TO-RECOVERY PREDICTOR (XGBoost)")
    print("="*60)

    df = generate_data()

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

    X = df[feature_cols].values
    y = df['days_to_full_recovery'].values

    print(f"  Dataset: {len(df)} | Target mean: {y.mean():.1f} days | std: {y.std():.1f}")

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.20, random_state=RANDOM_STATE)

    model = xgb.XGBRegressor(
        n_estimators=300, max_depth=6, learning_rate=0.05,
        subsample=0.8, colsample_bytree=0.8, random_state=RANDOM_STATE,
        n_jobs=-1, eval_metric='rmse', early_stopping_rounds=20,
    )
    model.fit(X_train, y_train, eval_set=[(X_test, y_test)], verbose=False)

    y_pred = np.clip(model.predict(X_test), 0, None)
    mae  = mean_absolute_error(y_test, y_pred)
    rmse = np.sqrt(mean_squared_error(y_test, y_pred))
    r2   = r2_score(y_test, y_pred)

    print(f"  MAE  : {mae:.1f} days")
    print(f"  RMSE : {rmse:.1f} days")
    print(f"  R²   : {r2:.4f}")

    joblib.dump(model, os.path.join(MODELS_DIR, 'days_predictor.pkl'))
    joblib.dump({'feature_cols': feature_cols}, os.path.join(MODELS_DIR, 'days_encoder.pkl'))
    print("  [✓] Saved days_predictor.pkl")

    return {
        'model': 'days_predictor',
        'algorithm': 'XGBRegressor',
        'n_samples': len(df),
        'mae_days': round(mae, 1),
        'rmse_days': round(rmse, 1),
        'r2': round(r2, 4),
        'features': feature_cols,
        'trained_at': datetime.utcnow().isoformat(),
    }


if __name__ == '__main__':
    metrics = train()
    print(json.dumps(metrics, indent=2))
