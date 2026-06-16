'use client';
import { RecoveryPrediction } from '@/lib/types';
import { Calendar, Clock, TrendingUp, Target, Zap } from 'lucide-react';

interface RecoveryPredictionCardProps {
  prediction: RecoveryPrediction | null;
  currentMobility: number;
  targetMobility?: number;
  injuryType: string;
  daysSinceInjury: number;
}

export default function RecoveryPredictionCard({
  prediction, currentMobility, targetMobility = 100,
  injuryType, daysSinceInjury,
}: RecoveryPredictionCardProps) {
  const pct = prediction?.recovery_percentage ?? 0;
  const daysLeft = prediction?.days_to_recovery ?? 90;
  const conf = prediction?.confidence ?? 0.75;

  // Projected in 2 weeks (linear interpolation)
  const dailyRate = pct > 0 ? (pct / daysSinceInjury) : 0.5;
  const projected2wk = Math.min(100, Math.round(currentMobility + dailyRate * 14));

  const formatDate = (iso: string) => {
    if (!iso) return '--';
    return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const recoveryColor = pct >= 75 ? '#22c55e' : pct >= 50 ? '#eab308' : '#f97316';
  const mobilityLoss = Math.max(0, targetMobility - currentMobility);

  return (
    <div className="glass" style={{ padding: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
        <TrendingUp size={16} color="#6366f1" />
        <span style={{ fontWeight: 700, fontSize: 15, color: '#f1f5f9' }}>AI Recovery Prediction</span>
        <div style={{ marginLeft: 'auto', fontSize: 10, color: '#475569', background: 'rgba(255,255,255,0.05)', padding: '3px 8px', borderRadius: 20 }}>
          Confidence: <span style={{ color: '#94a3b8', fontWeight: 600 }}>{Math.round(conf * 100)}%</span>
        </div>
      </div>

      {/* Recovery % big display */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
        <div style={{ flex: 1, background: `${recoveryColor}0d`, borderRadius: 12, padding: '14px', border: `1px solid ${recoveryColor}25`, textAlign: 'center' }}>
          <div style={{ fontSize: 10, color: '#64748b', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Recovery</div>
          <div style={{ fontSize: 32, fontWeight: 900, color: recoveryColor, fontFamily: "'Space Grotesk',sans-serif", lineHeight: 1 }}>{Math.round(pct)}%</div>
          <div className="progress-bar" style={{ marginTop: 8 }}>
            <div className="progress-fill" style={{ width: `${pct}%`, background: recoveryColor, boxShadow: `0 0 8px ${recoveryColor}66` }} />
          </div>
        </div>

        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ background: 'rgba(255,255,255,0.04)', borderRadius: 10, padding: '10px 12px' }}>
            <div style={{ fontSize: 10, color: '#475569', marginBottom: 2 }}>Days Remaining</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: '#f1f5f9', fontFamily: "'Space Grotesk',sans-serif" }}>{daysLeft}</div>
          </div>
          <div style={{ background: 'rgba(255,255,255,0.04)', borderRadius: 10, padding: '10px 12px' }}>
            <div style={{ fontSize: 10, color: '#475569', marginBottom: 2 }}>Model</div>
            <div style={{ fontSize: 11, color: '#818cf8', fontWeight: 600 }}>{prediction?.model_used ?? 'Rule-based'}</div>
          </div>
        </div>
      </div>

      {/* Dates */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 14 }}>
        <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: 10, padding: '10px 12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 4 }}>
            <Calendar size={11} color="#6366f1" />
            <span style={{ fontSize: 10, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Recovery Date</span>
          </div>
          <div style={{ fontSize: 13, fontWeight: 600, color: '#e2e8f0' }}>{formatDate(prediction?.recovery_date ?? '')}</div>
        </div>
        <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: 10, padding: '10px 12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 4 }}>
            <Target size={11} color="#22c55e" />
            <span style={{ fontSize: 10, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Return to Play</span>
          </div>
          <div style={{ fontSize: 13, fontWeight: 600, color: '#4ade80' }}>{formatDate(prediction?.return_to_play_date ?? '')}</div>
        </div>
      </div>

      {/* Live prediction */}
      <div style={{ background: 'rgba(99,102,241,0.08)', borderRadius: 10, padding: '12px 14px', border: '1px solid rgba(99,102,241,0.2)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
          <Zap size={12} color="#818cf8" />
          <span style={{ fontSize: 11, color: '#818cf8', fontWeight: 600 }}>Live Prediction Update</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
          {[
            { label: 'Current ROM', value: `${Math.round(currentMobility)}%`, color: '#94a3b8' },
            { label: 'Projected 2 wks', value: `${projected2wk}%`, color: '#818cf8' },
            { label: 'Target ROM', value: `${targetMobility}%`, color: '#22c55e' },
          ].map(({ label, value, color }) => (
            <div key={label} style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 9, color: '#475569', marginBottom: 3, textTransform: 'uppercase' }}>{label}</div>
              <div style={{ fontSize: 16, fontWeight: 800, color, fontFamily: "'Space Grotesk',sans-serif" }}>{value}</div>
            </div>
          ))}
        </div>
        {mobilityLoss > 0 && (
          <div style={{ marginTop: 10, fontSize: 11, color: '#64748b', textAlign: 'center' }}>
            <span style={{ color: '#f97316', fontWeight: 700 }}>{Math.round(mobilityLoss)}%</span>
            {' '}mobility gap · Full recovery in approx.{' '}
            <span style={{ color: '#818cf8', fontWeight: 700 }}>{daysLeft} days</span>
          </div>
        )}
      </div>
    </div>
  );
}
