"""
train_all.py
─────────────
Master training runner. Trains all 5 models in sequence,
saves them to /ai-service/models/, and writes manifest.json.
"""

import sys, os, json
from datetime import datetime

sys.path.insert(0, os.path.dirname(__file__))

MODELS_DIR = os.path.join(os.path.dirname(__file__), '..', 'models')
os.makedirs(MODELS_DIR, exist_ok=True)

def run_all():
    print("\n" + "█"*60)
    print("  ARIP AI SERVICE — MODEL TRAINING PIPELINE")
    print("  " + datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S UTC"))
    print("█"*60)

    manifest = {
        'trained_at': datetime.utcnow().isoformat(),
        'models': {}
    }

    # ── Model 1: Severity Classifier ──────────────────────────────────────────
    try:
        from train_severity_classifier import train as train_severity
        m = train_severity()
        manifest['models']['severity_classifier'] = m
    except Exception as e:
        print(f"  ❌ Severity classifier failed: {e}")
        manifest['models']['severity_classifier'] = {'error': str(e)}

    # ── Model 2: Recovery Predictor ───────────────────────────────────────────
    try:
        from train_recovery_predictor import train as train_recovery
        m = train_recovery()
        manifest['models']['recovery_predictor'] = m
    except Exception as e:
        print(f"  ❌ Recovery predictor failed: {e}")
        manifest['models']['recovery_predictor'] = {'error': str(e)}

    # ── Model 3: Days Predictor ───────────────────────────────────────────────
    try:
        from train_days_predictor import train as train_days
        m = train_days()
        manifest['models']['days_predictor'] = m
    except Exception as e:
        print(f"  ❌ Days predictor failed: {e}")
        manifest['models']['days_predictor'] = {'error': str(e)}

    # ── Model 4: Exercise Recommender ─────────────────────────────────────────
    try:
        from train_exercise_recommender import train as train_recommender
        m = train_recommender()
        manifest['models']['exercise_recommender'] = m
    except Exception as e:
        print(f"  ❌ Exercise recommender failed: {e}")
        manifest['models']['exercise_recommender'] = {'error': str(e)}

    # ── Model 5: Re-Injury Risk Classifier ───────────────────────────────────
    try:
        from train_reinjury_risk import train as train_reinjury
        m = train_reinjury()
        manifest['models']['reinjury_risk_classifier'] = m
    except Exception as e:
        print(f"  ❌ Reinjury risk failed: {e}")
        manifest['models']['reinjury_risk_classifier'] = {'error': str(e)}

    # ── Write manifest ────────────────────────────────────────────────────────
    manifest_path = os.path.join(MODELS_DIR, 'manifest.json')
    with open(manifest_path, 'w') as f:
        json.dump(manifest, f, indent=2)

    print("\n" + "="*60)
    print("  TRAINING COMPLETE")
    print(f"  Manifest saved → {manifest_path}")
    print("="*60)

    # Summary table
    print("\n  Model Summary:")
    print(f"  {'Model':<35} {'Status':<10} {'Key Metric'}")
    print("  " + "-"*65)
    for name, info in manifest['models'].items():
        if 'error' in info:
            print(f"  {name:<35} {'FAILED':<10} {info['error'][:30]}")
        else:
            metric = (
                f"Acc={info.get('accuracy','?')}" if 'accuracy' in info else
                f"MAE={info.get('mae','?')}" if 'mae' in info else
                f"MAE={info.get('mae_days','?')}d" if 'mae_days' in info else
                f"n={info.get('n_exercises','?')}"
            )
            print(f"  {name:<35} {'OK':<10} {metric}")

    return manifest


if __name__ == '__main__':
    run_all()
