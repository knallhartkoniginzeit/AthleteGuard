'use client';
import { useEffect } from 'react';
import Sidebar from '@/components/Sidebar';
import { useMobilityStore } from '@/lib/store';
import { Brain, AlertTriangle, Calendar, Target, TrendingUp, Shield } from 'lucide-react';
import { getColorHex, getMobilityColor } from '@/lib/types';

export default function PredictionsPage() {
  const store = useMobilityStore();
  useEffect(() => { store.setActiveTab('predictions'); }, []);

  const pred = store.recoveryPrediction;
  const risk = store.reinjuryRisk;
  const mob = store.overallMobility;
  const mobHex = getColorHex(getMobilityColor(mob));

  const riskColor = risk?.risk_level === 'high' ? '#ef4444' : risk?.risk_level === 'medium' ? '#f97316' : '#22c55e';
  const riskEmoji = risk?.risk_level === 'high' ? '🔴' : risk?.risk_level === 'medium' ? '🟠' : '🟢';

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg-primary)' }}>
      <Sidebar />
      <main className="main-content" style={{ flex: 1 }}>
        <div style={{ marginBottom: 20 }}>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)', fontFamily: "'Space Grotesk',sans-serif", display: 'flex', alignItems: 'center', gap: 8 }}>
            <Brain size={22} color="#6366f1" /> AI Predictions
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginTop: 2 }}>
            {store.athleteName} · {store.injuryType} · Day {store.daysSinceInjury}
          </p>
        </div>

        {(!pred && !risk) ? (
          <div className="glass" style={{ padding: 40, textAlign: 'center' }}>
            <Brain size={40} color="#374151" style={{ margin: '0 auto 16px' }} />
            <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8 }}>No predictions available</div>
            <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>Run an assessment from the Dashboard to generate AI-powered predictions.</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: 20 }}>
            {/* Recovery prediction */}
            {pred && (
              <div className="glass" style={{ padding: 24, gridColumn: '1 / -1' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20 }}>
                  <Target size={18} color="#6366f1" />
                  <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>Recovery Forecast</h2>
                  <span style={{ marginLeft: 'auto', fontSize: 11, color: '#6366f1', background: 'rgba(99,102,241,0.1)', padding: '2px 10px', borderRadius: 20 }}>
                    {pred.confidence}% confidence · {pred.model_used}
                  </span>
                </div>

                {/* Key metrics row */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 20 }}>
                  {[
                    { label: 'Recovery Progress', val: `${pred.recovery_percentage}%`, color: mobHex, icon: <TrendingUp size={14} /> },
                    { label: 'Days to Recovery', val: `${pred.days_to_recovery}d`, color: '#60a5fa', icon: <Calendar size={14} /> },
                    { label: 'Recovery Date', val: pred.recovery_date, color: '#22c55e', icon: <Calendar size={14} /> },
                    { label: 'Return to Play', val: pred.return_to_play_date, color: '#a78bfa', icon: <Shield size={14} /> },
                  ].map(({ label, val, color, icon }) => (
                    <div key={label} style={{ background: `${color}0d`, border: `1px solid ${color}22`, borderRadius: 12, padding: '16px 14px', textAlign: 'center' }}>
                      <div style={{ color, display: 'flex', justifyContent: 'center', marginBottom: 8 }}>{icon}</div>
                      <div style={{ fontSize: 18, fontWeight: 800, color, fontFamily: "'Space Grotesk',sans-serif", marginBottom: 4 }}>{val}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{label}</div>
                    </div>
                  ))}
                </div>

                {/* Progress bar */}
                <div style={{ marginBottom: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 12 }}>
                    <span style={{ color: 'var(--text-muted)' }}>Recovery Progress</span>
                    <span style={{ color: mobHex, fontWeight: 700 }}>{pred.recovery_percentage}% recovered</span>
                  </div>
                  <div style={{ height: 12, borderRadius: 6, background: 'rgba(255,255,255,0.06)', overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${pred.recovery_percentage}%`, background: `linear-gradient(90deg, #6366f1, ${mobHex})`, borderRadius: 6, transition: 'width 0.6s ease', boxShadow: `0 0 12px ${mobHex}66` }} />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4, fontSize: 10, color: 'var(--text-muted)' }}>
                    <span>0% (Injury)</span>
                    <span>100% (Full Recovery)</span>
                  </div>
                </div>
              </div>
            )}

            {/* Reinjury risk */}
            {risk && (
              <div className="glass" style={{ padding: 24, borderTop: `3px solid ${riskColor}` }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20 }}>
                  <AlertTriangle size={18} color={riskColor} />
                  <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>Re-Injury Risk</h2>
                </div>

                {/* Big risk score */}
                <div style={{ textAlign: 'center', marginBottom: 20 }}>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>RISK SCORE</div>
                  <div style={{ fontSize: 64, fontWeight: 900, color: riskColor, fontFamily: "'Space Grotesk',sans-serif", lineHeight: 1, textShadow: `0 0 24px ${riskColor}66` }}>
                    {risk.risk_score}
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: riskColor, marginTop: 4 }}>
                    {riskEmoji} {risk.risk_level.toUpperCase()} RISK
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                    {risk.confidence}% model confidence
                  </div>
                </div>

                {/* Risk gauge bar */}
                <div style={{ height: 10, borderRadius: 5, background: 'rgba(255,255,255,0.06)', overflow: 'hidden', marginBottom: 16, position: 'relative' }}>
                  <div style={{ position: 'absolute', left: 0, top: 0, height: '100%', width: '33%', background: 'linear-gradient(90deg, #22c55e, #86efac)', opacity: 0.5, borderRadius: '5px 0 0 5px' }} />
                  <div style={{ position: 'absolute', left: '33%', top: 0, height: '100%', width: '34%', background: 'linear-gradient(90deg, #eab308, #fde047)', opacity: 0.5 }} />
                  <div style={{ position: 'absolute', left: '67%', top: 0, height: '100%', width: '33%', background: 'linear-gradient(90deg, #f97316, #ef4444)', opacity: 0.5, borderRadius: '0 5px 5px 0' }} />
                  {/* Needle */}
                  <div style={{ position: 'absolute', top: -2, left: `calc(${risk.risk_score}% - 2px)`, width: 4, height: 14, background: 'white', borderRadius: 2, boxShadow: `0 0 8px ${riskColor}` }} />
                </div>

                {/* Risk factors */}
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8 }}>Risk Factors</div>
                  {risk.risk_factors.map((f, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, marginBottom: 6, padding: '8px 10px', background: `${riskColor}08`, borderRadius: 8, border: `1px solid ${riskColor}18` }}>
                      <AlertTriangle size={12} color={riskColor} style={{ marginTop: 1, flexShrink: 0 }} />
                      <span style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.4 }}>{f}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Current status card */}
            <div className="glass" style={{ padding: 24 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20 }}>
                <Brain size={18} color="#6366f1" />
                <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>Current Status</h2>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {[
                  { label: 'Overall Mobility', val: mob > 0 ? `${Math.round(mob)}%` : 'N/A', color: mobHex },
                  { label: 'Injury', val: store.injuryType, color: '#6366f1' },
                  { label: 'Side', val: store.injurySide === 'bilateral' ? 'Bilateral' : `${store.injurySide} side`, color: store.injurySide === 'left' ? '#60a5fa' : '#f97316' },
                  { label: 'Sport', val: store.sport, color: '#94a3b8' },
                  { label: 'Severity', val: store.severity, color: store.severity === 'mild' ? '#22c55e' : store.severity === 'moderate' ? '#eab308' : '#ef4444' },
                  { label: 'Days Since Injury', val: `Day ${store.daysSinceInjury}`, color: '#94a3b8' },
                  { label: 'Pain Level', val: `${store.painLevel}/10`, color: store.painLevel <= 3 ? '#22c55e' : store.painLevel <= 6 ? '#eab308' : '#ef4444' },
                ].map(({ label, val, color }) => (
                  <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                    <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{label}</span>
                    <span style={{ fontSize: 13, fontWeight: 700, color, textTransform: 'capitalize' }}>{val}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
