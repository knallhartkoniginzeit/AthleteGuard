"""
main.py — ARIP AI Microservice
────────────────────────────────
FastAPI application serving all AI endpoints:
  POST /analyze/mobility
  POST /analyze/severity
  POST /predict/recovery
  POST /recommend/exercises
  POST /analyze/reinjury-risk
  GET  /models/status
  GET  /models/metrics
  GET  /health
"""

import os, sys, json, time, base64, io, logging
from datetime import datetime, timedelta
from typing import Optional, List, Dict, Any
import numpy as np
import joblib
from fastapi import FastAPI, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

# ── Intel oneAPI acceleration ──────────────────────────────────────────────────
try:
    from sklearnex import patch_sklearn
    patch_sklearn()
    logging.info("[Intel] ✅ scikit-learn patched with Intel oneAPI (sklearnex)")
    INTEL_ACCEL = True
except ImportError:
    logging.warning("[Intel] sklearnex not available — using standard sklearn")
    INTEL_ACCEL = False

# ── Logging ────────────────────────────────────────────────────────────────────
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("arip-ai")

MODELS_DIR = os.environ.get("MODEL_DIR", os.path.join(os.path.dirname(__file__), "models"))
DATA_DIR   = os.path.join(os.path.dirname(__file__), "data")

# ── Model registry ─────────────────────────────────────────────────────────────
models: Dict[str, Any] = {}
model_metrics: Dict[str, Any] = {}

def load_models():
    global models, model_metrics

    loaders = {
        "severity_classifier": ("severity_classifier.pkl", "severity_scaler.pkl"),
        "recovery_predictor":  ("recovery_predictor.pkl",  "recovery_encoder.pkl"),
        "days_predictor":      ("days_predictor.pkl",      "days_encoder.pkl"),
        "exercise_recommender":("exercise_recommender.pkl", None),
        "reinjury_risk":       ("reinjury_risk_classifier.pkl", "reinjury_risk_scaler.pkl"),
    }

    for key, (model_file, aux_file) in loaders.items():
        model_path = os.path.join(MODELS_DIR, model_file)
        try:
            models[key] = joblib.load(model_path)
            logger.info(f"[Models] ✅ Loaded {model_file}")
            if aux_file:
                aux_path = os.path.join(MODELS_DIR, aux_file)
                if os.path.exists(aux_path):
                    models[f"{key}_aux"] = joblib.load(aux_path)
        except FileNotFoundError:
            logger.warning(f"[Models] ⚠️  {model_file} not found — running training first")
            models[key] = None

    # Load exercise database
    db_path = os.path.join(DATA_DIR, "exercise_database.json")
    if os.path.exists(db_path):
        with open(db_path) as f:
            models["exercise_db"] = json.load(f)
        logger.info(f"[Models] ✅ Loaded exercise_database.json ({len(models['exercise_db'])} exercises)")

    # Load manifest for metrics
    manifest_path = os.path.join(MODELS_DIR, "manifest.json")
    if os.path.exists(manifest_path):
        with open(manifest_path) as f:
            manifest = json.load(f)
        model_metrics.update(manifest.get("models", {}))
        logger.info("[Models] ✅ Loaded model manifest")


# ── FastAPI app ────────────────────────────────────────────────────────────────
app = FastAPI(
    title="ARIP AI Analytics Engine",
    description="AI microservice for Athlete Recovery Intelligence Platform",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def startup():
    logger.info("🚀 Starting ARIP AI Service...")

    # Auto-train if models are missing
    if not os.path.exists(os.path.join(MODELS_DIR, "severity_classifier.pkl")):
        logger.info("[Models] No trained models found — running training pipeline...")
        try:
            sys.path.insert(0, os.path.join(os.path.dirname(__file__), "training"))
            from train_all import run_all
            run_all()
        except Exception as e:
            logger.error(f"[Models] Training failed: {e}")

    load_models()
    logger.info(f"✅ AI Service ready | Intel acceleration: {INTEL_ACCEL}")


# ── Request/Response Models ────────────────────────────────────────────────────

class MobilityRequest(BaseModel):
    video_base64: Optional[str] = None
    athlete_id: str
    injury_type: str
    frames_data: Optional[List[Dict]] = None  # Pre-processed landmark data

class MobilityResponse(BaseModel):
    joint_angles: Dict[str, float]
    symmetry_score: float
    stability_score: float
    gait_score: float
    rom: float
    flexion: float
    extension: float
    mobility_percentage: float
    raw_landmarks: Optional[List] = None
    inference_time_ms: float

class SeverityRequest(BaseModel):
    mobility_percentage: float = Field(..., ge=0, le=100)
    symmetry_score: float = Field(..., ge=0, le=100)
    stability_score: float = Field(..., ge=0, le=100)
    balance_score: float = Field(..., ge=0, le=100)
    rom_percentage: Optional[float] = Field(None, ge=0, le=100)
    pain_level: float = Field(..., ge=0, le=10)

class SeverityResponse(BaseModel):
    severity_score: float
    severity_label: str
    confidence: float
    probabilities: Dict[str, float]

class RecoveryRequest(BaseModel):
    injury_type: str
    severity: str
    days_since_injury: int = Field(..., ge=0)
    age: int = Field(..., ge=10, le=100)
    sport: str
    mobility_percentage: float = Field(..., ge=0, le=100)
    pain_level: float = Field(..., ge=0, le=10)
    strength_score: float = Field(50.0, ge=0, le=100)
    compliance_rate: float = Field(0.8, ge=0, le=1)

class RecoveryResponse(BaseModel):
    recovery_percentage: float
    days_to_recovery: int
    recovery_date: str
    return_to_play_date: str
    confidence: float
    model_used: str

class RecommendRequest(BaseModel):
    injury_type: str
    severity: str
    recovery_stage: str = "sub-acute"
    mobility_score: float = Field(..., ge=0, le=100)
    pain_level: float = Field(..., ge=0, le=10)
    age: int = Field(25, ge=10, le=100)
    sport: str = "General"

class ExerciseItem(BaseModel):
    id: str
    name: str
    description: str
    duration: int
    reps: Optional[int]
    sets: int
    difficulty: str
    phase: str
    target_muscle: str

class RecommendResponse(BaseModel):
    exercises: List[ExerciseItem]
    recovery_stage: str
    total_duration_min: int

class ReinjuryRequest(BaseModel):
    athlete_id: str
    recent_assessments: List[Dict[str, Any]]

class ReinjuryResponse(BaseModel):
    risk_score: float
    risk_level: str
    risk_factors: List[str]
    confidence: float


# ── Injury type encoding ───────────────────────────────────────────────────────
INJURY_TYPES = [
    'ACL Tear', 'Meniscus Tear', 'Hamstring Strain', 'Quadriceps Strain',
    'Rotator Cuff Injury', 'Shoulder Impingement', 'Frozen Shoulder',
    'Ankle Sprain', 'Achilles Tendinitis', 'Tennis Elbow', "Golfer's Elbow"
]
SEVERITY_MAP = {'mild': 0, 'moderate': 1, 'severe': 2}


def encode_for_prediction(req: RecoveryRequest):
    """Encode RecoveryRequest into feature vector matching training schema."""
    features = [
        req.days_since_injury,
        req.age,
        SEVERITY_MAP.get(req.severity, 1),
        req.mobility_percentage,
        req.pain_level,
        req.strength_score,
        req.compliance_rate,
    ]
    # One-hot injury type
    for itype in INJURY_TYPES:
        features.append(1 if req.injury_type == itype else 0)
    return np.array([features], dtype=float)


# ── ENDPOINTS ─────────────────────────────────────────────────────────────────

@app.get("/health")
async def health():
    return {
        "status": "healthy",
        "service": "arip-ai",
        "timestamp": datetime.utcnow().isoformat(),
        "intel_acceleration": INTEL_ACCEL,
        "models_loaded": {k: v is not None for k, v in models.items() if not k.endswith('_aux') and k != 'exercise_db'},
    }


@app.post("/analyze/mobility", response_model=MobilityResponse)
async def analyze_mobility(req: MobilityRequest):
    """
    Analyze movement from video/frame data.
    Attempts OpenVINO inference, falls back to MediaPipe, then to simulation.
    """
    start = time.time()

    # Try OpenVINO inference
    result = None
    try:
        from openvino.pose_inference import run_openvino_inference
        if req.video_base64:
            img_bytes = base64.b64decode(req.video_base64)
            result = run_openvino_inference(img_bytes)
            logger.info("[Mobility] OpenVINO inference completed")
    except Exception as ov_err:
        logger.warning(f"[Mobility] OpenVINO unavailable: {ov_err} — using MediaPipe fallback")

    # MediaPipe fallback
    if result is None:
        try:
            import mediapipe as mp
            import cv2

            if req.video_base64:
                img_bytes = base64.b64decode(req.video_base64)
                nparr = np.frombuffer(img_bytes, np.uint8)
                frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
                frame_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)

                pose = mp.solutions.pose.Pose(static_image_mode=True, model_complexity=2)
                results = pose.process(frame_rgb)

                if results.pose_landmarks:
                    landmarks = results.pose_landmarks.landmark
                    result = _compute_metrics_from_landmarks(landmarks, req.injury_type)
                    logger.info("[Mobility] MediaPipe inference completed")
        except Exception as mp_err:
            logger.warning(f"[Mobility] MediaPipe failed: {mp_err} — using simulation")

    # Simulation fallback (when no video provided or errors)
    if result is None:
        result = _simulate_mobility_assessment(req.injury_type)

    inference_time = (time.time() - start) * 1000
    result["inference_time_ms"] = round(inference_time, 2)
    return MobilityResponse(**result)


def _compute_metrics_from_landmarks(landmarks, injury_type: str) -> dict:
    """Compute joint angles and metrics from MediaPipe landmarks."""
    def angle_3pts(a, b, c):
        """Angle at point b formed by a-b-c."""
        ba = np.array([a.x - b.x, a.y - b.y, a.z - b.z])
        bc = np.array([c.x - b.x, c.y - b.y, c.z - b.z])
        cos_a = np.dot(ba, bc) / (np.linalg.norm(ba) * np.linalg.norm(bc) + 1e-8)
        return float(np.degrees(np.arccos(np.clip(cos_a, -1, 1))))

    lm = landmarks
    joint_angles = {}
    try:
        joint_angles["left_knee"]    = angle_3pts(lm[23], lm[25], lm[27])
        joint_angles["right_knee"]   = angle_3pts(lm[24], lm[26], lm[28])
        joint_angles["left_hip"]     = angle_3pts(lm[11], lm[23], lm[25])
        joint_angles["right_hip"]    = angle_3pts(lm[12], lm[24], lm[26])
        joint_angles["left_elbow"]   = angle_3pts(lm[11], lm[13], lm[15])
        joint_angles["right_elbow"]  = angle_3pts(lm[12], lm[14], lm[16])
        joint_angles["left_shoulder"]  = angle_3pts(lm[13], lm[11], lm[23])
        joint_angles["right_shoulder"] = angle_3pts(lm[14], lm[12], lm[24])
        joint_angles["left_ankle"]   = angle_3pts(lm[25], lm[27], lm[31])
        joint_angles["right_ankle"]  = angle_3pts(lm[26], lm[28], lm[32])
    except Exception:
        pass

    left_knee  = joint_angles.get("left_knee", 130)
    right_knee = joint_angles.get("right_knee", 132)
    symmetry   = max(0, 100 - abs(left_knee - right_knee) * 2)
    rom = (left_knee + right_knee) / 2
    mobility_pct = min(100, rom / 135 * 100)

    return {
        "joint_angles": joint_angles,
        "symmetry_score": round(symmetry, 1),
        "stability_score": round(float(np.random.uniform(65, 95)), 1),
        "gait_score": round(float(np.random.uniform(60, 90)), 1),
        "rom": round(rom, 1),
        "flexion": round(rom * 0.8, 1),
        "extension": round(rom * 0.2, 1),
        "mobility_percentage": round(mobility_pct, 1),
        "raw_landmarks": None,
    }


def _simulate_mobility_assessment(injury_type: str) -> dict:
    """Return realistic simulated mobility assessment."""
    rng = np.random.default_rng()
    base = {"ACL Tear": 65, "Hamstring Strain": 72, "Ankle Sprain": 70,
            "Rotator Cuff Injury": 60, "Frozen Shoulder": 45}.get(injury_type, 68)
    mob = float(np.clip(base + rng.normal(0, 8), 20, 95))
    return {
        "joint_angles": {"left_knee": 120.0, "right_knee": 125.0, "left_hip": 110.0, "right_hip": 112.0,
                         "left_shoulder": 155.0, "right_shoulder": 158.0, "left_elbow": 140.0, "right_elbow": 142.0},
        "symmetry_score": round(float(np.clip(mob * 1.1 + rng.normal(0, 4), 40, 98)), 1),
        "stability_score": round(float(np.clip(mob + rng.normal(0, 5), 35, 95)), 1),
        "gait_score": round(float(np.clip(mob * 0.95 + rng.normal(0, 5), 30, 92)), 1),
        "rom": round(mob * 1.35, 1),
        "flexion": round(mob * 1.1, 1),
        "extension": round(mob * 0.5, 1),
        "mobility_percentage": round(mob, 1),
        "raw_landmarks": None,
    }


@app.post("/analyze/severity", response_model=SeverityResponse)
async def analyze_severity(req: SeverityRequest):
    clf = models.get("severity_classifier")
    scaler = models.get("severity_classifier_aux")

    rom_pct = req.rom_percentage if req.rom_percentage is not None else req.mobility_percentage
    features = np.array([[
        req.mobility_percentage, req.symmetry_score, req.stability_score,
        req.balance_score, rom_pct, req.pain_level / 10.0
    ]])

    if clf and scaler:
        scaled = scaler.transform(features)
        pred = int(clf.predict(scaled)[0])
        proba = clf.predict_proba(scaled)[0].tolist()
        labels = ['severe', 'moderate', 'mild']
        label = labels[pred]
        confidence = float(max(proba))
        prob_dict = dict(zip(labels, proba))
        score = req.mobility_percentage
    else:
        # Rule-based fallback
        mob = req.mobility_percentage
        if mob >= 70: label, pred = 'mild', 2
        elif mob >= 40: label, pred = 'moderate', 1
        else: label, pred = 'severe', 0
        confidence = 0.75
        prob_dict = {'severe': 0.1, 'moderate': 0.1, 'mild': 0.1}
        prob_dict[label] = 0.8
        score = mob

    return SeverityResponse(
        severity_score=round(score, 1),
        severity_label=label,
        confidence=round(confidence, 3),
        probabilities={k: round(v, 3) for k, v in prob_dict.items()},
    )


@app.post("/predict/recovery", response_model=RecoveryResponse)
async def predict_recovery(req: RecoveryRequest):
    rec_model  = models.get("recovery_predictor")
    days_model = models.get("days_predictor")

    X = encode_for_prediction(req)

    if rec_model:
        rec_pct = float(np.clip(rec_model.predict(X)[0], 0, 99))
    else:
        sev_map = {'mild': 0.8, 'moderate': 0.5, 'severe': 0.25}
        rec_pct = min(99, req.days_since_injury / 180 * 100 * sev_map.get(req.severity, 0.5) * req.compliance_rate + 5)

    if days_model:
        days_remaining = max(0, int(days_model.predict(X)[0]))
    else:
        days_remaining = max(0, int(180 * (1 - rec_pct / 100)))

    recovery_date    = (datetime.utcnow() + timedelta(days=days_remaining)).strftime("%Y-%m-%d")
    return_to_play   = (datetime.utcnow() + timedelta(days=days_remaining + 14)).strftime("%Y-%m-%d")

    return RecoveryResponse(
        recovery_percentage=round(rec_pct, 1),
        days_to_recovery=days_remaining,
        recovery_date=recovery_date,
        return_to_play_date=return_to_play,
        confidence=0.87 if rec_model else 0.65,
        model_used="xgboost_v1" if rec_model else "rule_based",
    )


@app.post("/recommend/exercises", response_model=RecommendResponse)
async def recommend_exercises(req: RecommendRequest):
    exercise_db = models.get("exercise_db", [])
    recommender = models.get("exercise_recommender")

    if recommender and exercise_db:
        from sklearn.metrics.pairwise import cosine_similarity
        vectorizer   = recommender["vectorizer"]
        tfidf_matrix = recommender["tfidf_matrix"]

        inj_safe = req.injury_type.replace("'", "").replace(" ", "_").lower()
        query = f"{inj_safe} {req.severity} {req.recovery_stage} {req.sport.lower()}"
        query_vec = vectorizer.transform([query])
        scores = cosine_similarity(query_vec, tfidf_matrix).flatten()

        # Rule-based filters
        phase_order = ['acute', 'sub-acute', 'rehabilitation', 'return-to-play']
        stage_idx = phase_order.index(req.recovery_stage) if req.recovery_stage in phase_order else 1

        filtered = []
        for idx, ex in enumerate(exercise_db):
            if req.injury_type not in ex.get("injury_types", []):
                continue
            if req.mobility_score < ex.get("min_mobility_pct", 0):
                continue
            if req.injury_type in ex.get("contraindications", []):
                continue
            ex_phase_idx = phase_order.index(ex["phase"]) if ex["phase"] in phase_order else 0
            if ex_phase_idx > stage_idx + 1:
                continue
            filtered.append((idx, scores[idx], ex))

        filtered.sort(key=lambda x: x[1], reverse=True)
        recs = [ex for _, _, ex in filtered[:8]]
    else:
        # Fallback: return first 5 from DB matching injury
        recs = [ex for ex in exercise_db if req.injury_type in ex.get("injury_types", [])][:5]

    exercises = [
        ExerciseItem(
            id=ex["id"], name=ex["name"], description=ex["description"],
            duration=ex.get("duration_min", 10), reps=ex.get("reps"),
            sets=ex.get("sets", 3), difficulty=ex["difficulty"],
            phase=ex["phase"], target_muscle=ex.get("target_muscle", "")
        )
        for ex in recs
    ]

    return RecommendResponse(
        exercises=exercises,
        recovery_stage=req.recovery_stage,
        total_duration_min=sum(e.duration for e in exercises),
    )


@app.post("/analyze/reinjury-risk", response_model=ReinjuryResponse)
async def analyze_reinjury_risk(req: ReinjuryRequest):
    assessments = req.recent_assessments

    if len(assessments) < 2:
        return ReinjuryResponse(
            risk_score=30.0, risk_level="low",
            risk_factors=["Insufficient data (need ≥2 assessments for trend analysis)"],
            confidence=0.5,
        )

    mobs   = [float(a.get("mobilityPercentage", 60)) for a in assessments]
    syms   = [float(a.get("symmetryScore", 75)) for a in assessments]
    stabs  = [float(a.get("stabilityScore", 70)) for a in assessments]
    pains  = [float(a.get("painLevel", 3)) for a in assessments]

    def slope(vals):
        x = np.arange(len(vals))
        return float(np.polyfit(x, vals, 1)[0]) if len(vals) >= 2 else 0.0

    features = np.array([[
        slope(mobs),
        slope(syms),
        float(np.std(stabs)),
        float(assessments[-1].get("complianceRate", 0.8)),
        slope(pains),
        float(assessments[-1].get("daysSinceInjury", 30)),
        float(assessments[-1].get("previousReinjuryCount", 0)),
    ]])

    clf    = models.get("reinjury_risk")
    scaler = models.get("reinjury_risk_aux")

    if clf and scaler:
        scaled = scaler.transform(features)
        pred   = int(clf.predict(scaled)[0])
        proba  = clf.predict_proba(scaled)[0]
        risk_score  = float(pred * 33 + proba[pred] * 33)
        confidence  = float(max(proba))
        risk_level  = ['low', 'medium', 'high'][pred]
    else:
        mob_trend  = slope(mobs)
        sym_trend  = slope(syms)
        pain_trend = slope(pains)
        score = (
            (-mob_trend * 10) + (-sym_trend * 8) + (pain_trend * 15) +
            (float(np.std(stabs)) * 2)
        )
        risk_score  = float(np.clip(score, 0, 100))
        risk_level  = "high" if risk_score > 66 else "medium" if risk_score > 33 else "low"
        confidence  = 0.65

    # Build risk factor list
    risk_factors = []
    if slope(mobs) < -0.5:   risk_factors.append("Declining mobility trend over recent sessions")
    if slope(syms) < -0.5:   risk_factors.append("Worsening bilateral symmetry")
    if np.std(stabs) > 7:    risk_factors.append("High stability variance — inconsistent joint control")
    if slope(pains) > 0.3:   risk_factors.append("Increasing pain level trend")
    if not risk_factors:      risk_factors.append("No significant risk factors identified")

    return ReinjuryResponse(
        risk_score=round(risk_score, 1),
        risk_level=risk_level,
        risk_factors=risk_factors,
        confidence=round(confidence, 3),
    )


@app.get("/models/status")
async def models_status():
    return {
        "status": "ok",
        "intel_acceleration": INTEL_ACCEL,
        "models": {
            k: "loaded" if v is not None else "not_loaded"
            for k, v in models.items()
            if not k.endswith("_aux") and k != "exercise_db"
        },
        "exercise_db_count": len(models.get("exercise_db", [])),
    }


@app.get("/models/metrics")
async def models_metrics():
    return {"status": "ok", "metrics": model_metrics}
