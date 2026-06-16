'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import JointHeatmap from '@/components/JointHeatmap';
import ReadinessCard from '@/components/ReadinessCard';
import RecoveryPredictionCard from '@/components/RecoveryPredictionCard';
import { MobilityBar } from '@/components/MobilityOverlay';
import { useMobilityStore } from '@/lib/store';
import { getAIHealth, analyzeMobility, predictRecovery, recommendExercises, analyzeReinjuryRisk } from '@/lib/api';
import { getColorHex, getMobilityColor, INJURY_PROFILES } from '@/lib/types';
import { EXERCISE_LIBRARY } from '@/lib/mockData';
import { Activity, TrendingUp, AlertTriangle, Zap, BarChart2, RefreshCw, MapPin } from 'lucide-react';

const INJURY_TYPES = Object.keys(INJURY_PROFILES);
const SPORTS = ['Football', 'Basketball', 'Tennis', 'Swimming', 'Running', 'Cycling', 'Soccer', 'General'];
const SIDES = [
  { value: 'left', label: '◀ Left' },
  { value: 'right', label: 'Right ▶' },
  { value: 'bilateral', label: '⟺ Both' },
];

function generateSimulatedAssessment(injuryType: string, mob?: number) {
  // Injury-specific baseline mobility values
  const baselines: Record<string, number> = {
    'ACL Tear': 72, 'Hamstring Strain': 68, 'Rotator Cuff Injury': 58,
    'Frozen Shoulder': 44, 'Ankle Sprain': 74, 'Meniscus Tear': 65,
    'Shoulder Impingement': 60, 'Wrist Sprain': 70,
  };
  const profile = INJURY_PROFILES[injuryType] || INJURY_PROFILES['ACL Tear'];
  // Use provided mob or deterministically vary by daysSinceInjury
  const base = baselines[injuryType] ?? 65;
  const m = mob ?? base;

  // Compute each joint angle from m deterministically
  const kneeAngle     = Math.round(Math.min(170, m * (profile.targetAngle / 100) * 1.2));
  const hipAngle      = Math.round(Math.min(175, m * 1.5 + 20));
  const shoulderAngle = Math.round(Math.min(175, m * 1.6 + 30));
  const elbowAngle    = Math.round(Math.min(155, m * 1.4 + 20));
  const ankleAngle    = Math.round(Math.min(125, m * 0.9 + 20));
  const wristAngle    = profile.primaryJoint === 'wrist'
    ? Math.round(Math.min(180, m * 1.7))
    : 170;

  const symmetry  = Math.min(97, Math.round(m * 1.05));
  const stability = Math.min(95, Math.round(m + 12));
  const gait      = Math.min(92, Math.round(m * 0.95));

  return {
    joint_angles: {
      left_knee:      kneeAngle,
      right_knee:     Math.round(kneeAngle * 0.97),
      left_hip:       hipAngle,
      right_hip:      Math.round(hipAngle * 0.98),
      left_shoulder:  shoulderAngle,
      right_shoulder: Math.round(shoulderAngle * 0.97),
      left_elbow:     elbowAngle,
      right_elbow:    Math.round(elbowAngle * 0.98),
      left_ankle:     ankleAngle,
      right_ankle:    Math.round(ankleAngle * 0.98),
      left_wrist:     wristAngle,
      right_wrist:    Math.round(wristAngle * 0.97),
    },
    symmetry_score:    symmetry,
    stability_score:   stability,
    gait_score:        gait,
    rom:               Math.round(m * 1.35),
    flexion:           Math.round(m * 1.0),
    extension:         Math.round(m * 0.35),
    mobility_percentage: Math.round(m),
    inference_time_ms: 12,
  };
}

function generateSimulatedPrediction(injuryType: string, severity: string, daysSince: number, mob: number) {
  const daysLeft = Math.max(7, Math.round((100 - mob) * 1.8 - daysSince * 0.3));
  const recDate = new Date(); recDate.setDate(recDate.getDate() + daysLeft);
  const rtpDate = new Date(); rtpDate.setDate(rtpDate.getDate() + daysLeft + 21);
  return {
    recovery_percentage: Math.round(mob),
    days_to_recovery: daysLeft,
    recovery_date: recDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
    return_to_play_date: rtpDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
    confidence: 78 + Math.round(Math.random() * 10),
    model_used: 'AthleteGuard-Sim',
  };
}

function generateSimulatedRisk(mob: number, severity: string) {
  const score = Math.round(100 - mob * 0.7 - (severity === 'mild' ? 20 : severity === 'moderate' ? 10 : 0));
  return {
    risk_score: Math.max(10, Math.min(90, score)),
    risk_level: score > 60 ? 'high' : score > 35 ? 'medium' : 'low' as any,
    risk_factors: [
      'Incomplete ROM recovery',
      severity === 'severe' ? 'Severe initial injury' : 'Moderate strain pattern',
      'Bilateral load asymmetry',
    ],
    confidence: 75 + Math.round(Math.random() * 12),
  };
}

export default function Dashboard() {
  const store = useMobilityStore();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    store.setActiveTab('dashboard');
    getAIHealth()
      .then(() => store.setAiOnline(true))
      .catch(() => store.setAiOnline(false));
  }, []);

  const runAssessment = async () => {
    setLoading(true);
    setError(null);
    try {
      // Try live AI
      const result = await analyzeMobility({ athlete_id: store.athleteId, injury_type: store.injuryType });
      store.setAssessment(result);
      store.addToHistory(result);

      const [pred, risk, exResp] = await Promise.allSettled([
        predictRecovery({ injury_type: store.injuryType, severity: store.severity, days_since_injury: store.daysSinceInjury, age: store.ageYears, sport: store.sport, mobility_percentage: result.mobility_percentage, pain_level: store.painLevel }),
        analyzeReinjuryRisk({ athlete_id: store.athleteId, recent_assessments: store.mobilityHistory.slice(0, 5) }),
        recommendExercises({ injury_type: store.injuryType, severity: store.severity, recovery_stage: result.mobility_percentage > 70 ? 'advanced' : result.mobility_percentage > 50 ? 'intermediate' : 'early', mobility_score: result.mobility_percentage, pain_level: store.painLevel, age: store.ageYears, sport: store.sport }),
      ]);
      if (pred.status === 'fulfilled') store.setRecoveryPrediction(pred.value);
      if (risk.status === 'fulfilled') store.setReinjuryRisk(risk.value);
      if (exResp.status === 'fulfilled') store.setExerciseRecommendations(exResp.value);
    } catch {
      // Fallback simulated
      const simulated = generateSimulatedAssessment(store.injuryType);
      store.setAssessment(simulated);
      store.addToHistory(simulated);
      store.setRecoveryPrediction(generateSimulatedPrediction(store.injuryType, store.severity, store.daysSinceInjury, simulated.mobility_percentage));
      store.setReinjuryRisk(generateSimulatedRisk(simulated.mobility_percentage, store.severity));
      store.setExerciseRecommendations(EXERCISE_LIBRARY[store.injuryType] ?? EXERCISE_LIBRARY['ACL Tear']);
      setError('AI service offline — using simulated assessment data');
    }
    setLoading(false);
  };

  const mob = store.overallMobility;
  const color = getMobilityColor(mob);
  const hex = getColorHex(color);
  const profile = INJURY_PROFILES[store.injuryType] || INJURY_PROFILES['ACL Tear'];
  const sideColor = store.injurySide === 'left' ? '#60a5fa' : store.injurySide === 'right' ? '#f97316' : '#a78bfa';
  const sideLabel = store.injurySide === 'left' ? 'Left Side' : store.injurySide === 'right' ? 'Right Side' : 'Bilateral';

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg-primary)' }}>
      <Sidebar />
      <main className="main-content" style={{ flex: 1 }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)', fontFamily: "'Space Grotesk',sans-serif" }}>
              Mobility Dashboard
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginTop: 2, display: 'flex', alignItems: 'center', gap: 6 }}>
              {store.athleteName} · {store.injuryType} ·
              <span style={{ color: sideColor, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 3 }}>
                <MapPin size={12} /> {sideLabel}
              </span>
              · Day {store.daysSinceInjury}
            </p>
          </div>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <button id="run-assessment-btn" className="btn-primary" onClick={runAssessment} disabled={loading} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <RefreshCw size={14} style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }} />
              {loading ? 'Analyzing…' : 'Run Assessment'}
            </button>
            <button
              onClick={() => { store.logout(); router.push('/login'); }}
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', fontSize: 13, background: 'rgba(239,68,68,0.1)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 8, cursor: 'pointer', fontWeight: 600 }}
            >
              Sign Out
            </button>
          </div>
        </div>

        {error && (
          <div style={{ background: 'rgba(249,115,22,0.08)', border: '1px solid rgba(249,115,22,0.2)', borderRadius: 10, padding: '10px 14px', marginBottom: 16, fontSize: 13, color: '#fb923c', display: 'flex', gap: 6, alignItems: 'center' }}>
            <AlertTriangle size={14} /> {error}
          </div>
        )}

        {/* Config row */}
        <div className="glass" style={{ padding: '14px 16px', marginBottom: 20, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: 12, flex: 1, flexWrap: 'wrap', alignItems: 'flex-end' }}>
            {/* Dropdowns */}
            {[
              { label: 'Injury', val: store.injuryType, set: store.setInjuryType, opts: INJURY_TYPES },
              { label: 'Severity', val: store.severity, set: (v: string) => store.setSeverity(v as any), opts: ['mild', 'moderate', 'severe'] },
              { label: 'Sport', val: store.sport, set: store.setSport, opts: SPORTS },
            ].map(({ label, val, set, opts }) => (
              <div key={label}>
                <div style={{ fontSize: 10, color: 'var(--text-muted)', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.07em' }}>{label}</div>
                <select value={val} onChange={e => set(e.target.value)}
                  style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid var(--border)', borderRadius: 8, padding: '6px 10px', color: 'var(--text-primary)', fontSize: 13, cursor: 'pointer', outline: 'none' }}>
                  {opts.map(o => <option key={o} value={o} style={{ background: '#1e293b' }}>{o}</option>)}
                </select>
              </div>
            ))}

            {/* Injury Side Selector */}
            <div>
              <div style={{ fontSize: 10, color: 'var(--text-muted)', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.07em' }}>Injury Side</div>
              <div style={{ display: 'flex', gap: 4 }}>
                {SIDES.map(s => (
                  <button key={s.value} onClick={() => store.setInjurySide(s.value as any)}
                    style={{ padding: '6px 10px', borderRadius: 8, border: `1px solid ${store.injurySide === s.value ? sideColor : 'var(--border)'}`, background: store.injurySide === s.value ? `${sideColor}22` : 'rgba(255,255,255,0.04)', color: store.injurySide === s.value ? sideColor : 'var(--text-secondary)', fontSize: 12, cursor: 'pointer', fontWeight: store.injurySide === s.value ? 700 : 400 }}>
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Numbers */}
            {[
              { label: 'Age', val: store.ageYears, set: store.setAge, min: 10, max: 80 },
              { label: 'Days Injured', val: store.daysSinceInjury, set: store.setDaysSinceInjury, min: 0, max: 365 },
              { label: 'Pain (0-10)', val: store.painLevel, set: store.setPainLevel, min: 0, max: 10 },
            ].map(({ label, val, set, min, max }) => (
              <div key={label}>
                <div style={{ fontSize: 10, color: 'var(--text-muted)', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.07em' }}>{label}</div>
                <input type="number" min={min} max={max} value={val} onChange={e => set(Number(e.target.value))}
                  style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid var(--border)', borderRadius: 8, padding: '6px 10px', color: 'var(--text-primary)', fontSize: 13, width: 80, outline: 'none' }} />
              </div>
            ))}
          </div>
        </div>

        {/* Main grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.4fr) minmax(0,1fr)', gap: 20, marginBottom: 20 }}>
          {/* Left col */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {/* Overall mobility */}
            <div className="glass" style={{ padding: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
                <Activity size={16} color={hex} />
                <span style={{ fontWeight: 700, fontSize: 15, color: 'var(--text-primary)' }}>Overall Mobility</span>
                {/* Injury side badge */}
                <span style={{ marginLeft: 8, background: `${sideColor}22`, border: `1px solid ${sideColor}55`, borderRadius: 20, padding: '2px 10px', fontSize: 11, color: sideColor, fontWeight: 600 }}>
                  {sideLabel} · {store.injuryType}
                </span>
                {store.lastUpdated && (
                  <span style={{ marginLeft: 'auto', fontSize: 10, color: 'var(--text-muted)' }}>
                    Updated {new Date(store.lastUpdated).toLocaleTimeString()}
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
                <div style={{ textAlign: 'center', minWidth: 100 }}>
                  <div style={{ fontSize: 52, fontWeight: 900, color: hex, fontFamily: "'Space Grotesk',sans-serif", lineHeight: 1, textShadow: `0 0 24px ${hex}66` }}>
                    {mob > 0 ? `${Math.round(mob)}%` : '--'}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                    {mob > 0 ? (color === 'green' ? '🟢 Normal' : color === 'yellow' ? '🟡 Mild Restriction' : color === 'orange' ? '🟠 Moderate Loss' : '🔴 Severe Restriction') : 'No data yet'}
                  </div>
                </div>
                <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  {[
                    { label: 'Symmetry', val: store.currentAssessment?.symmetry_score, unit: '%' },
                    { label: 'Stability', val: store.currentAssessment?.stability_score, unit: '%' },
                    { label: 'ROM', val: store.currentAssessment?.rom, unit: '°' },
                    { label: 'Gait', val: store.currentAssessment?.gait_score, unit: '%' },
                  ].map(({ label, val, unit }) => {
                    const v = val !== undefined ? Math.round(val) : null;
                    const c = v && unit === '%' ? getColorHex(getMobilityColor(v)) : '#6366f1';
                    return (
                      <div key={label} style={{ background: 'rgba(255,255,255,0.04)', borderRadius: 10, padding: '10px 12px' }}>
                        <div style={{ fontSize: 10, color: 'var(--text-muted)', marginBottom: 2, textTransform: 'uppercase' }}>{label}</div>
                        <div style={{ fontSize: 18, fontWeight: 800, color: c, fontFamily: "'Space Grotesk',sans-serif" }}>
                          {v !== null ? `${v}${unit}` : '--'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Joint scores */}
            <div className="glass" style={{ padding: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                <BarChart2 size={16} color="#6366f1" />
                <span style={{ fontWeight: 700, fontSize: 15, color: 'var(--text-primary)' }}>Joint Mobility Scores</span>
              </div>
              {store.jointScores.length > 0 ? (
                store.jointScores.map(s => (
                  <MobilityBar key={s.name} label={s.name} percentage={s.percentage} angle={s.angle} targetAngle={s.targetAngle} injurySide={store.injurySide} primaryJoint={profile.primaryJoint} />
                ))
              ) : (
                <div style={{ textAlign: 'center', padding: '20px 0', color: 'var(--text-muted)', fontSize: 13 }}>
                  Run an assessment to see joint scores
                </div>
              )}
            </div>

            {/* Recovery prediction */}
            <RecoveryPredictionCard prediction={store.recoveryPrediction} currentMobility={mob} injuryType={store.injuryType} daysSinceInjury={store.daysSinceInjury} />
          </div>

          {/* Right col */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div className="glass" style={{ padding: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                <Zap size={16} color="#6366f1" />
                <span style={{ fontWeight: 700, fontSize: 15, color: 'var(--text-primary)' }}>Joint Heat Map</span>
                <span style={{ marginLeft: 'auto', fontSize: 11, color: sideColor, fontWeight: 600 }}>{sideLabel}</span>
              </div>
              <JointHeatmap scores={store.jointScores} injurySide={store.injurySide} />
            </div>
            <ReadinessCard scores={store.readinessScores} />
          </div>
        </div>

        {/* Session History */}
        {store.mobilityHistory.length > 1 && (
          <div className="glass" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
              <TrendingUp size={16} color="#6366f1" />
              <span style={{ fontWeight: 700, fontSize: 15, color: 'var(--text-primary)' }}>Session History</span>
              <span style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--text-muted)' }}>{store.mobilityHistory.length} sessions</span>
            </div>
            <div style={{ display: 'flex', gap: 4, alignItems: 'flex-end', height: 60 }}>
              {store.mobilityHistory.slice(0, 30).reverse().map((a, i) => {
                const h = Math.max(8, (a.mobility_percentage / 100) * 60);
                const c = getColorHex(getMobilityColor(a.mobility_percentage));
                return (
                  <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                    <div title={`Session ${i + 1}: ${Math.round(a.mobility_percentage)}%`}
                      style={{ width: '100%', height: h, background: c, borderRadius: 3, boxShadow: `0 0 6px ${c}66`, minWidth: 6, cursor: 'default' }} />
                  </div>
                );
              })}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 11, color: 'var(--text-muted)' }}>
              <span>Oldest</span>
              <span>Most Recent: {mob > 0 ? `${Math.round(mob)}%` : '--'}</span>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
