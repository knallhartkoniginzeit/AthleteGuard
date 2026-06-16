'use client';
import { useEffect } from 'react';
import Sidebar from '@/components/Sidebar';
import { useMobilityStore } from '@/lib/store';
import { Shield, Activity, CheckCircle, XCircle, AlertTriangle } from 'lucide-react';
import { getColorHex, getMobilityColor, getReadinessLevel } from '@/lib/types';

function ReadinessMeter({ label, value, color, icon }: { label: string; value: number; color: string; icon: React.ReactNode }) {
  const pct = Math.round(value);
  return (
    <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: 12, padding: '16px 20px', border: `1px solid ${color}22` }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ color }}>{icon}</div>
          <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>{label}</span>
        </div>
        <span style={{ fontSize: 22, fontWeight: 900, color, fontFamily: "'Space Grotesk',sans-serif" }}>
          {pct > 0 ? `${pct}%` : '--'}
        </span>
      </div>
      {/* Bar */}
      <div style={{ height: 8, borderRadius: 4, background: 'rgba(255,255,255,0.07)', overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${pct}%`, background: `linear-gradient(90deg, ${color}88, ${color})`, borderRadius: 4, transition: 'width 0.6s ease', boxShadow: `0 0 8px ${color}66` }} />
      </div>
      <div style={{ marginTop: 8, fontSize: 11, color: 'var(--text-muted)' }}>
        {pct >= 85 ? '✅ In normal range' : pct >= 70 ? '⚠️ Mild restriction' : pct >= 50 ? '🟠 Moderate limitation' : pct > 0 ? '🔴 Significant limitation' : 'No data yet'}
      </div>
    </div>
  );
}

function ReadinessChecklist({ scores }: { scores: { mobility: number, balance: number, symmetry: number, strength: number, overall: number } }) {
  const checks = [
    { label: 'Mobility ≥ 85%', pass: scores.mobility >= 85 },
    { label: 'Balance/Stability ≥ 80%', pass: scores.balance >= 80 },
    { label: 'Bilateral Symmetry ≥ 85%', pass: scores.symmetry >= 85 },
    { label: 'Strength Estimate ≥ 75%', pass: scores.strength >= 75 },
    { label: 'Overall Score ≥ 80%', pass: scores.overall >= 80 },
  ];
  const passed = checks.filter(c => c.pass).length;
  const allPass = passed === checks.length;

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>Return-to-Play Checklist</span>
        <span style={{ fontSize: 12, fontWeight: 700, color: allPass ? '#22c55e' : '#f97316' }}>
          {passed}/{checks.length} criteria met
        </span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {checks.map(({ label, pass }) => (
          <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 8, background: pass ? 'rgba(34,197,94,0.06)' : 'rgba(239,68,68,0.06)', border: `1px solid ${pass ? '#22c55e' : '#ef4444'}22` }}>
            {pass ? <CheckCircle size={16} color="#22c55e" /> : <XCircle size={16} color="#ef4444" />}
            <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{label}</span>
            <span style={{ marginLeft: 'auto', fontSize: 11, fontWeight: 700, color: pass ? '#22c55e' : '#ef4444' }}>
              {pass ? 'PASS' : 'NOT YET'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ReadinessPage() {
  const store = useMobilityStore();
  useEffect(() => { store.setActiveTab('readiness'); }, []);

  const scores = store.readinessScores;
  const hasData = scores.overall > 0;
  const level = getReadinessLevel(scores.overall);
  const levelColor = getColorHex(level.color);

  const METRICS = [
    { key: 'mobility', label: 'Mobility', color: getColorHex(getMobilityColor(scores.mobility)), icon: <Activity size={16} /> },
    { key: 'balance', label: 'Balance & Stability', color: '#60a5fa', icon: <Shield size={16} /> },
    { key: 'symmetry', label: 'Bilateral Symmetry', color: '#a78bfa', icon: <Activity size={16} /> },
    { key: 'strength', label: 'Strength Estimate', color: '#f97316', icon: <Shield size={16} /> },
  ] as const;

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg-primary)' }}>
      <Sidebar />
      <main className="main-content" style={{ flex: 1 }}>
        <div style={{ marginBottom: 20 }}>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)', fontFamily: "'Space Grotesk',sans-serif", display: 'flex', alignItems: 'center', gap: 8 }}>
            <Shield size={22} color="#6366f1" /> Readiness Assessment
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginTop: 2 }}>
            {store.athleteName} · {store.injuryType} · Comprehensive return-to-play evaluation
          </p>
        </div>

        {!hasData ? (
          <div className="glass" style={{ padding: 40, textAlign: 'center' }}>
            <Shield size={40} color="#374151" style={{ margin: '0 auto 16px' }} />
            <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8 }}>No readiness data yet</div>
            <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>Run an assessment from the Dashboard to compute your readiness scores.</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: 20 }}>
            {/* Overall readiness hero */}
            <div className="glass" style={{ padding: 24, gridColumn: '1 / -1', background: `linear-gradient(135deg, rgba(99,102,241,0.06), ${levelColor}06)`, borderTop: `3px solid ${levelColor}` }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
                {/* Big score */}
                <div style={{ textAlign: 'center', minWidth: 140 }}>
                  <div style={{ fontSize: 72, fontWeight: 900, color: levelColor, fontFamily: "'Space Grotesk',sans-serif", lineHeight: 1, textShadow: `0 0 30px ${levelColor}66` }}>
                    {scores.overall}%
                  </div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: levelColor, marginTop: 6 }}>
                    {level.emoji} {level.label}
                  </div>
                </div>

                <div style={{ flex: 1, minWidth: 200 }}>
                  {/* Overall bar */}
                  <div style={{ marginBottom: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 12 }}>
                      <span style={{ color: 'var(--text-muted)' }}>Overall Readiness</span>
                      <span style={{ color: levelColor, fontWeight: 700 }}>{scores.overall}%</span>
                    </div>
                    <div style={{ height: 16, borderRadius: 8, background: 'rgba(255,255,255,0.06)', overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${scores.overall}%`, background: `linear-gradient(90deg, #6366f1, ${levelColor})`, borderRadius: 8, transition: 'width 0.8s ease', boxShadow: `0 0 16px ${levelColor}88` }} />
                    </div>
                  </div>
                  {/* Zones reference */}
                  <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                    {[
                      { range: '90-100%', label: '🏆 Competition Ready', color: '#22c55e' },
                      { range: '75-90%', label: '💪 Training Ready', color: '#eab308' },
                      { range: '50-75%', label: '⚠️ Limited Activity', color: '#f97316' },
                      { range: '<50%', label: '🛑 Not Ready', color: '#ef4444' },
                    ].map(z => (
                      <div key={z.range} style={{ fontSize: 11, color: z.color, display: 'flex', alignItems: 'center', gap: 4 }}>
                        <div style={{ width: 6, height: 6, borderRadius: '50%', background: z.color }} />
                        <span style={{ color: 'var(--text-muted)' }}>{z.range}</span> {z.label}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Advisory */}
                <div style={{ padding: '14px 18px', background: `${levelColor}12`, border: `1px solid ${levelColor}30`, borderRadius: 12, maxWidth: 240 }}>
                  <div style={{ fontSize: 11, color: levelColor, fontWeight: 700, marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Medical Advisory</div>
                  <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                    {scores.overall >= 90 ? 'Athlete demonstrates competition-level readiness. Full return to sport permitted with sports physician sign-off.' :
                     scores.overall >= 75 ? 'Suitable for full training sessions. Avoid competitive play until all criteria pass.' :
                     scores.overall >= 50 ? 'Engage in light activity and rehabilitation exercises only. No contact sport.' :
                     'Rest and focused rehabilitation required. No physical activity beyond prescribed exercises.'}
                  </p>
                </div>
              </div>
            </div>

            {/* Individual metric meters */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {METRICS.map(m => (
                <ReadinessMeter
                  key={m.key}
                  label={m.label}
                  value={scores[m.key]}
                  color={m.color}
                  icon={m.icon}
                />
              ))}
            </div>

            {/* Checklist */}
            <div className="glass" style={{ padding: 24 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
                <AlertTriangle size={16} color="#6366f1" />
                <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>Return-to-Play Gate</h2>
              </div>
              <ReadinessChecklist scores={scores} />

              <div style={{ marginTop: 20, padding: '12px 16px', background: 'rgba(99,102,241,0.06)', borderRadius: 10, border: '1px solid rgba(99,102,241,0.15)' }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#818cf8', marginBottom: 4 }}>Strength Note</div>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  Strength estimate: <strong style={{ color: getColorHex(getMobilityColor(scores.strength)) }}>{scores.strength.toFixed(2)}%</strong>.
                  This is computed from mobility data. For accurate strength assessment, request a Biodex isokinetic evaluation.
                </p>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
