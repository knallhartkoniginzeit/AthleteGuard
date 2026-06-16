'use client';
import { getReadinessLevel } from '@/lib/types';
import { Shield, Target, Activity, Zap, Trophy } from 'lucide-react';

interface ReadinessScores {
  mobility: number;
  balance: number;
  symmetry: number;
  strength: number;
  overall: number;
}

interface ReadinessCardProps {
  scores: ReadinessScores;
}

const DIMENSIONS = [
  { key: 'mobility', label: 'Mobility', icon: Activity, desc: 'Joint ROM & flexibility' },
  { key: 'balance', label: 'Balance', icon: Target, desc: 'Stability & proprioception' },
  { key: 'symmetry', label: 'Symmetry', icon: Zap, desc: 'Bilateral comparison' },
  { key: 'strength', label: 'Strength', icon: Shield, desc: 'Estimated muscular output' },
] as const;

function RadialGauge({ value, size = 80 }: { value: number; size?: number }) {
  const r = (size / 2) - 8;
  const circ = 2 * Math.PI * r;
  const dash = (value / 100) * circ;
  const color = value >= 85 ? '#22c55e' : value >= 70 ? '#eab308' : value >= 50 ? '#f97316' : '#ef4444';

  return (
    <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={6} />
      <circle
        cx={size/2} cy={size/2} r={r}
        fill="none"
        stroke={color}
        strokeWidth={6}
        strokeDasharray={`${dash} ${circ}`}
        strokeLinecap="round"
        style={{
          filter: `drop-shadow(0 0 6px ${color}88)`,
          transition: 'stroke-dasharray 0.8s cubic-bezier(0.4,0,0.2,1)',
        }}
      />
      <text
        x={size/2} y={size/2}
        textAnchor="middle" dominantBaseline="middle"
        fill={color} fontSize={13} fontWeight={800}
        fontFamily="'Space Grotesk',sans-serif"
        style={{ transform: 'rotate(90deg)', transformOrigin: `${size/2}px ${size/2}px` }}
      >
        {value}%
      </text>
    </svg>
  );
}

export default function ReadinessCard({ scores }: ReadinessCardProps) {
  const overall = scores.overall;
  const { label, color, emoji } = getReadinessLevel(overall);
  const colorHex = color === 'green' ? '#22c55e' : color === 'yellow' ? '#eab308' : color === 'orange' ? '#f97316' : '#ef4444';

  return (
    <div className="glass" style={{ padding: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 18 }}>
        <Trophy size={16} color="#6366f1" />
        <span style={{ fontWeight: 700, fontSize: 15, color: '#f1f5f9' }}>Recovery Readiness Score</span>
      </div>

      {/* Overall big gauge */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '12px 16px', background: `${colorHex}0d`, borderRadius: 12, border: `1px solid ${colorHex}25`, marginBottom: 18 }}>
        <RadialGauge value={overall} size={88} />
        <div>
          <div style={{ fontSize: 11, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Overall Score</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: colorHex, fontFamily: "'Space Grotesk',sans-serif", margin: '2px 0' }}>
            {overall}%
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <span style={{ fontSize: 14 }}>{emoji}</span>
            <span style={{ fontSize: 13, fontWeight: 600, color: colorHex }}>{label}</span>
          </div>
        </div>
      </div>

      {/* Classification scale */}
      <div style={{ marginBottom: 18, background: 'rgba(255,255,255,0.03)', borderRadius: 8, padding: '8px 10px' }}>
        <div style={{ fontSize: 10, color: '#475569', marginBottom: 6, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Readiness Scale</div>
        <div style={{ display: 'flex', height: 6, borderRadius: 3, overflow: 'hidden', gap: 1 }}>
          {[['#ef4444', 50, '0–50%'], ['#f97316', 25, '50–75%'], ['#eab308', 15, '75–90%'], ['#22c55e', 10, '90–100%']].map(([c, w, lbl]) => (
            <div key={lbl as string} style={{ flex: w as number, background: c as string, position: 'relative' }} title={lbl as string} />
          ))}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontSize: 9, color: '#475569' }}>
          <span>🛑 Not Ready</span>
          <span>⚠️ Limited</span>
          <span>💪 Training</span>
          <span>🏆 Competition</span>
        </div>
        {/* Pointer */}
        <div style={{
          marginTop: 2,
          marginLeft: `${Math.min(98, overall)}%`,
          width: 0, height: 0,
          borderLeft: '4px solid transparent', borderRight: '4px solid transparent',
          borderBottom: `6px solid ${colorHex}`,
          transform: 'translateX(-4px)',
          transition: 'margin-left 0.6s ease',
        }} />
      </div>

      {/* 4 dimensions */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        {DIMENSIONS.map(({ key, label: dl, icon: Icon, desc }) => {
          const val = scores[key];
          const c = val >= 85 ? '#22c55e' : val >= 70 ? '#eab308' : val >= 50 ? '#f97316' : '#ef4444';
          return (
            <div key={key} style={{
              background: `${c}0a`,
              borderRadius: 10,
              padding: '10px 12px',
              border: `1px solid ${c}20`,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                <Icon size={13} color={c} />
                <span style={{ fontSize: 12, fontWeight: 600, color: '#e2e8f0' }}>{dl}</span>
              </div>
              <div style={{ fontSize: 20, fontWeight: 800, color: c, fontFamily: "'Space Grotesk',sans-serif" }}>{val}%</div>
              <div style={{ fontSize: 9, color: '#475569', marginTop: 2 }}>{desc}</div>
              <div className="progress-bar" style={{ marginTop: 6 }}>
                <div className="progress-fill" style={{ width: `${val}%`, background: c, boxShadow: `0 0 6px ${c}66` }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
