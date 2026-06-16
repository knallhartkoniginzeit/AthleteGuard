'use client';
import { useEffect, useState } from 'react';
import Sidebar from '@/components/Sidebar';
import CameraTracker from '@/components/CameraTracker';
import JointHeatmap from '@/components/JointHeatmap';
import { AngleBadge, JointScoreList } from '@/components/MobilityOverlay';
import { useMobilityStore } from '@/lib/store';
import { INJURY_PROFILES, getColorHex, getMobilityColor } from '@/lib/types';
import {
  Camera, Info, Crosshair, CheckCircle2, Clock, TrendingUp,
  Dumbbell, ChevronRight, AlertTriangle, RotateCcw,
} from 'lucide-react';

// ─── Assessment Results Panel ─────────────────────────────────────────────────
function AssessmentResultsPanel({
  onDismiss,
}: { onDismiss: () => void }) {
  const store = useMobilityStore();
  const mob = store.overallMobility;
  const hex = getColorHex(getMobilityColor(mob));
  const pred = store.recoveryPrediction;
  const risk = store.reinjuryRisk;
  const exercises = Array.isArray(store.exerciseRecommendations)
    ? store.exerciseRecommendations.slice(0, 4)
    : [];

  const riskColor = risk?.risk_level === 'high' ? '#ef4444'
    : risk?.risk_level === 'medium' ? '#eab308' : '#22c55e';

  return (
    <div style={{
      background: 'linear-gradient(135deg, rgba(99,102,241,0.08), rgba(34,197,94,0.05))',
      border: '1px solid rgba(99,102,241,0.25)',
      borderRadius: 16,
      padding: 20,
      marginTop: 16,
    }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10,
            background: 'rgba(34,197,94,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <CheckCircle2 size={18} color="#22c55e" />
          </div>
          <div>
            <div style={{ fontSize: 15, fontWeight: 800, color: '#f1f5f9' }}>Assessment Complete</div>
            <div style={{ fontSize: 11, color: '#64748b' }}>Based on {store.mobilityHistory.length} session(s)</div>
          </div>
        </div>
        <button
          onClick={onDismiss}
          style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, padding: '6px 12px', color: '#94a3b8', cursor: 'pointer', fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}
        >
          <RotateCcw size={12} /> New Assessment
        </button>
      </div>

      {/* Mobility + Recovery row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
        {/* Mobility score */}
        <div style={{ background: 'rgba(0,0,0,0.3)', borderRadius: 12, padding: '14px 16px', textAlign: 'center' }}>
          <div style={{ fontSize: 10, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 6 }}>
            Mobility Score
          </div>
          <div style={{ fontSize: 42, fontWeight: 900, color: hex, fontFamily: "'Space Grotesk',sans-serif", textShadow: `0 0 20px ${hex}55`, lineHeight: 1 }}>
            {mob > 0 ? `${Math.round(mob)}%` : '--'}
          </div>
          <div style={{ fontSize: 11, color: '#64748b', marginTop: 6 }}>
            {mob >= 85 ? '🟢 Normal Range' : mob >= 70 ? '🟡 Mild Restriction' : mob >= 50 ? '🟠 Moderate Loss' : '🔴 Severe Restriction'}
          </div>
        </div>

        {/* Metrics */}
        <div style={{ background: 'rgba(0,0,0,0.3)', borderRadius: 12, padding: '14px 16px' }}>
          {[
            { label: 'Symmetry',  val: store.currentAssessment?.symmetry_score,  unit: '%' },
            { label: 'Stability', val: store.currentAssessment?.stability_score,  unit: '%' },
            { label: 'ROM',       val: store.currentAssessment?.rom,              unit: '°' },
            { label: 'Gait',      val: store.currentAssessment?.gait_score,       unit: '%' },
          ].map(({ label, val, unit }) => {
            const v = val !== undefined ? Math.round(val) : null;
            const c = v !== null && unit === '%' ? getColorHex(getMobilityColor(v)) : '#6366f1';
            return (
              <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <span style={{ fontSize: 11, color: '#64748b' }}>{label}</span>
                <span style={{ fontSize: 13, fontWeight: 700, color: c, fontFamily: "'Space Grotesk',sans-serif" }}>
                  {v !== null ? `${v}${unit}` : '--'}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recovery prediction */}
      {pred && (
        <div style={{ background: 'rgba(0,0,0,0.3)', borderRadius: 12, padding: '12px 16px', marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
            <Clock size={13} color="#6366f1" />
            <span style={{ fontSize: 12, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.07em' }}>Recovery Timeline</span>
            <span style={{ marginLeft: 'auto', fontSize: 10, color: '#475569' }}>Confidence {pred.confidence}%</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div style={{ textAlign: 'center', background: 'rgba(99,102,241,0.08)', borderRadius: 8, padding: '10px 8px' }}>
              <div style={{ fontSize: 10, color: '#64748b', marginBottom: 4, textTransform: 'uppercase' }}>Days to Recovery</div>
              <div style={{ fontSize: 26, fontWeight: 900, color: '#818cf8', fontFamily: "'Space Grotesk',sans-serif" }}>{pred.days_to_recovery}</div>
              <div style={{ fontSize: 10, color: '#64748b' }}>est. {pred.recovery_date}</div>
            </div>
            <div style={{ textAlign: 'center', background: 'rgba(34,197,94,0.07)', borderRadius: 8, padding: '10px 8px' }}>
              <div style={{ fontSize: 10, color: '#64748b', marginBottom: 4, textTransform: 'uppercase' }}>Return to Play</div>
              <div style={{ fontSize: 14, fontWeight: 800, color: '#4ade80', fontFamily: "'Space Grotesk',sans-serif", marginTop: 4 }}>{pred.return_to_play_date}</div>
              <div style={{ fontSize: 10, color: '#64748b', marginTop: 4 }}>estimated date</div>
            </div>
          </div>
        </div>
      )}

      {/* Re-injury risk */}
      {risk && (
        <div style={{ background: 'rgba(0,0,0,0.3)', borderRadius: 12, padding: '10px 14px', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 10 }}>
          <AlertTriangle size={14} color={riskColor} />
          <div>
            <span style={{ fontSize: 12, fontWeight: 700, color: riskColor, textTransform: 'capitalize' }}>
              {risk.risk_level} Re-injury Risk
            </span>
            <span style={{ fontSize: 11, color: '#64748b', marginLeft: 8 }}>Score: {risk.risk_score}/100</span>
          </div>
          {risk.risk_factors[0] && (
            <span style={{ fontSize: 10, color: '#475569', marginLeft: 'auto' }}>{risk.risk_factors[0]}</span>
          )}
        </div>
      )}

      {/* Recommended exercises */}
      {exercises.length > 0 && (
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
            <Dumbbell size={13} color="#6366f1" />
            <span style={{ fontSize: 12, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
              Suggested Exercises
            </span>
            <span style={{ fontSize: 10, color: '#475569', marginLeft: 'auto' }}>
              Based on {mob >= 85 ? 'advanced' : mob >= 60 ? 'intermediate' : 'early'} recovery stage
            </span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {exercises.map((ex, i) => {
              const diffColor = ex.difficulty === 'beginner' ? '#22c55e' : ex.difficulty === 'intermediate' ? '#eab308' : '#ef4444';
              return (
                <div key={ex.id || i} style={{
                  background: 'rgba(99,102,241,0.06)', border: '1px solid rgba(99,102,241,0.12)',
                  borderRadius: 10, padding: '10px 12px',
                  display: 'flex', alignItems: 'flex-start', gap: 10,
                }}>
                  <div style={{
                    width: 28, height: 28, borderRadius: 8,
                    background: 'rgba(99,102,241,0.15)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    flexShrink: 0, fontSize: 13, fontWeight: 900, color: '#818cf8',
                  }}>
                    {i + 1}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: '#f1f5f9', marginBottom: 2 }}>
                      {ex.name}
                    </div>
                    <div style={{ fontSize: 11, color: '#64748b', marginBottom: 4 }}>
                      {ex.sets} sets × {ex.reps} reps
                    </div>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      <span style={{
                        fontSize: 10, padding: '2px 7px', borderRadius: 20,
                        background: `${diffColor}15`, color: diffColor, fontWeight: 600, textTransform: 'capitalize',
                      }}>
                        {ex.difficulty}
                      </span>
                      {ex.targetJoint && (
                        <span style={{ fontSize: 10, color: '#475569', background: 'rgba(255,255,255,0.05)', padding: '2px 6px', borderRadius: 10 }}>
                          {ex.targetJoint}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function TrackingPage() {
  const store   = useMobilityStore();
  const profile = INJURY_PROFILES[store.injuryType] || INJURY_PROFILES['ACL Tear'];
  const [showResults, setShowResults] = useState(false);

  useEffect(() => { store.setActiveTab('live-tracking'); }, []);

  // Detect when recording stops → show results panel
  useEffect(() => {
    if (!store.isRecording && store.currentAssessment && store.overallMobility > 0) {
      setShowResults(true);
    }
  }, [store.isRecording]);

  const primaryJointScore = store.jointScores.find(s =>
    s.name.toLowerCase().includes(profile.primaryJoint)
  );

  const mob = store.overallMobility;
  const hex = getColorHex(getMobilityColor(mob));

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg-primary)' }}>
      <Sidebar />
      <main className="main-content" style={{ flex: 1 }}>
        {/* Header */}
        <div style={{ marginBottom: 20 }}>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: '#f1f5f9', fontFamily: "'Space Grotesk',sans-serif", display: 'flex', alignItems: 'center', gap: 8 }}>
            <Camera size={20} color="#6366f1" /> Live Mobility Tracking
          </h1>
          <p style={{ color: '#64748b', fontSize: 13, marginTop: 3 }}>
            Real-time pose detection · <strong style={{ color: '#818cf8' }}>{profile.description}</strong> · {store.injuryType}
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.6fr) minmax(0,1fr)', gap: 20 }}>
          {/* Left — camera + results */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <CameraTracker />

            {/* Assessment results panel — shown after stopping */}
            {showResults && !store.isRecording && (
              <AssessmentResultsPanel onDismiss={() => setShowResults(false)} />
            )}

            {/* Legend */}
            <div className="glass" style={{ padding: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
                <Info size={13} color="#6366f1" />
                <span style={{ fontSize: 12, fontWeight: 600, color: '#94a3b8' }}>Color Legend — Mobility Score</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
                {[
                  { color: '#22c55e', range: '85–100%', label: 'Normal',   emoji: '🟢' },
                  { color: '#eab308', range: '70–85%',  label: 'Mild',     emoji: '🟡' },
                  { color: '#f97316', range: '50–70%',  label: 'Moderate', emoji: '🟠' },
                  { color: '#ef4444', range: '<50%',    label: 'Severe',   emoji: '🔴' },
                ].map(({ color, range, label, emoji }) => (
                  <div key={label} style={{ background: `${color}0d`, borderRadius: 8, padding: '8px 10px', border: `1px solid ${color}25`, textAlign: 'center' }}>
                    <div style={{ fontSize: 16, marginBottom: 2 }}>{emoji}</div>
                    <div style={{ fontSize: 11, fontWeight: 700, color }}>{label}</div>
                    <div style={{ fontSize: 10, color: '#475569' }}>{range}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Range reference */}
            <div className="glass" style={{ padding: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
                <Crosshair size={13} color="#6366f1" />
                <span style={{ fontSize: 12, fontWeight: 600, color: '#94a3b8' }}>Expected Range — {store.injuryType}</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                {[
                  { label: '🟢 Green Zone',  range: `${profile.rangeGreen[0]}°–${profile.rangeGreen[1]}°`,   color: '#22c55e' },
                  { label: '🟡 Yellow Zone', range: `${profile.rangeYellow[0]}°–${profile.rangeYellow[1]}°`, color: '#eab308' },
                  { label: '🟠 Orange Zone', range: `${profile.rangeOrange[0]}°–${profile.rangeOrange[1]}°`, color: '#f97316' },
                ].map(({ label, range, color }) => (
                  <div key={label} style={{ textAlign: 'center', padding: '8px 0' }}>
                    <div style={{ fontSize: 11, color: '#64748b', marginBottom: 3 }}>{label}</div>
                    <div style={{ fontSize: 14, fontWeight: 700, color }}>{range}</div>
                  </div>
                ))}
              </div>
              <div style={{ marginTop: 10, textAlign: 'center', fontSize: 11, color: '#475569' }}>
                Target: <span style={{ color: '#818cf8', fontWeight: 700 }}>{profile.targetAngle}°</span>
                {' '}· Healthy: <span style={{ color: '#22c55e', fontWeight: 700 }}>{profile.rangeGreen[0]}°–{profile.rangeGreen[1]}°</span>
              </div>
            </div>
          </div>

          {/* Right panel */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Primary joint */}
            {primaryJointScore && (
              <div className="glass" style={{ padding: 16 }}>
                <div style={{ fontSize: 11, color: '#64748b', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.07em' }}>
                  Primary — {profile.primaryJoint}
                </div>
                <AngleBadge
                  angle={primaryJointScore.angle}
                  targetAngle={primaryJointScore.targetAngle}
                  label={profile.description}
                />
                <div style={{ marginTop: 12, background: 'rgba(255,255,255,0.03)', borderRadius: 8, padding: '10px 12px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, textAlign: 'center' }}>
                    {[
                      { label: 'Current',  val: `${primaryJointScore.angle}°`,                                    color: getColorHex(primaryJointScore.color) },
                      { label: 'Expected', val: `${profile.targetAngle}°`,                                         color: '#22c55e' },
                      { label: 'Loss',     val: `${Math.max(0, profile.targetAngle - primaryJointScore.angle)}°`,  color: '#f97316' },
                    ].map(({ label, val, color }) => (
                      <div key={label}>
                        <div style={{ fontSize: 9, color: '#475569', marginBottom: 3, textTransform: 'uppercase' }}>{label}</div>
                        <div style={{ fontSize: 18, fontWeight: 800, color, fontFamily: "'Space Grotesk',sans-serif" }}>{val}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Mobility status */}
            <div className="glass" style={{ padding: 16 }}>
              <div style={{ textAlign: 'center', padding: '8px 0' }}>
                <div style={{ fontSize: 10, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 4 }}>
                  Mobility Status
                </div>
                <div style={{ fontSize: 44, fontWeight: 900, color: hex, fontFamily: "'Space Grotesk',sans-serif", textShadow: `0 0 20px ${hex}66` }}>
                  {mob > 0 ? `${Math.round(mob)}%` : '--'}
                </div>
                <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
                  {mob >= 85 ? '🟢 Normal Range'
                    : mob >= 70 ? '🟡 Mild Restriction'
                    : mob >= 50 ? '🟠 Moderate Mobility Loss'
                    : mob > 0 ? '🔴 Severe Restriction'
                    : 'Start assessment'}
                </div>
              </div>

              {/* Secondary metrics */}
              {store.currentAssessment && (
                <div style={{ marginTop: 12, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  {[
                    { label: 'Symmetry',  val: store.currentAssessment.symmetry_score,  unit: '%' },
                    { label: 'Stability', val: store.currentAssessment.stability_score,  unit: '%' },
                    { label: 'ROM',       val: store.currentAssessment.rom,              unit: '°' },
                    { label: 'Gait',      val: store.currentAssessment.gait_score,       unit: '%' },
                  ].map(({ label, val, unit }) => {
                    const v = Math.round(val);
                    const c = unit === '%' ? getColorHex(getMobilityColor(v)) : '#6366f1';
                    return (
                      <div key={label} style={{ background: 'rgba(255,255,255,0.04)', borderRadius: 8, padding: '8px 10px' }}>
                        <div style={{ fontSize: 9, color: '#475569', textTransform: 'uppercase', marginBottom: 2 }}>{label}</div>
                        <div style={{ fontSize: 16, fontWeight: 800, color: c, fontFamily: "'Space Grotesk',sans-serif" }}>
                          {v}{unit}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Joint heatmap */}
            <div className="glass" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#94a3b8', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                <TrendingUp size={13} color="#6366f1" /> Live Joint Heat Map
              </div>
              <JointHeatmap scores={store.jointScores} injurySide={store.injurySide} />
            </div>

            {/* All joint scores */}
            <div className="glass" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#94a3b8', marginBottom: 10 }}>All Joint Scores</div>
              {store.jointScores.length > 0
                ? <JointScoreList scores={store.jointScores} />
                : <div style={{ textAlign: 'center', fontSize: 12, color: '#475569', padding: '16px 0' }}>Start an assessment to see joint scores</div>
              }
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
