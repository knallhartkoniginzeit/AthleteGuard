'use client';
import { JointScore, getColorHex, getMobilityColor } from '@/lib/types';

interface AngleOverlayProps {
  angle: number;
  targetAngle: number;
  label: string;
  joint?: string;
}

export function AngleBadge({ angle, targetAngle, label, joint = 'Knee' }: AngleOverlayProps) {
  const pct = Math.min(100, Math.round((angle / targetAngle) * 100));
  const color = getMobilityColor(pct);
  const hex = getColorHex(color);
  const loss = Math.max(0, targetAngle - angle);

  const statusEmoji = color === 'green' ? '🟢' : color === 'yellow' ? '🟡' : color === 'orange' ? '🟠' : '🔴';
  const statusLabel = color === 'green' ? 'Normal' : color === 'yellow' ? 'Mild Restriction' : color === 'orange' ? 'Moderate Mobility Loss' : 'Severe Restriction';

  return (
    <div style={{
      background: 'rgba(0,0,0,0.82)',
      backdropFilter: 'blur(12px)',
      border: `1px solid ${hex}44`,
      borderRadius: 12,
      padding: '12px 14px',
      minWidth: 160,
      boxShadow: `0 0 16px ${hex}33`,
    }}>
      <div style={{ fontSize: 10, color: '#94a3b8', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.08em' }}>{label}</div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
        <span style={{ fontSize: 28, fontWeight: 800, color: hex, fontFamily: "'Space Grotesk',sans-serif" }}>
          {angle}°
        </span>
        <span style={{ fontSize: 11, color: '#64748b' }}>/ {targetAngle}°</span>
      </div>

      {/* Color bar */}
      <div style={{ margin: '8px 0', height: 4, borderRadius: 2, background: 'rgba(255,255,255,0.08)' }}>
        <div style={{
          height: '100%', borderRadius: 2,
          width: `${pct}%`,
          background: `linear-gradient(90deg, ${hex}88, ${hex})`,
          transition: 'width 0.4s ease',
          boxShadow: `0 0 6px ${hex}88`,
        }} />
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 6 }}>
        <span style={{ fontSize: 13 }}>{statusEmoji}</span>
        <span style={{ fontSize: 11, color: hex, fontWeight: 600 }}>{statusLabel}</span>
      </div>

      {loss > 0 && (
        <div style={{ marginTop: 6, fontSize: 10, color: '#64748b' }}>
          Loss: <span style={{ color: hex, fontWeight: 700 }}>{loss}°</span>
          {' '}· Target: <span style={{ color: '#94a3b8' }}>{targetAngle}°</span>
        </div>
      )}
    </div>
  );
}

interface MobilityBarProps {
  label: string;
  percentage: number;
  angle?: number;
  targetAngle?: number;
  showDetails?: boolean;
  injurySide?: 'left' | 'right' | 'bilateral';
  primaryJoint?: string; // e.g. 'knee', 'shoulder', 'wrist'
}

export function MobilityBar({ label, percentage, angle, targetAngle, showDetails = true, injurySide, primaryJoint }: MobilityBarProps) {
  const color = getMobilityColor(percentage);
  const hex = getColorHex(color);
  const filled = Math.round(percentage / 10);
  const empty = 10 - filled;

  // Which side is this joint on?
  const isLeft  = label.toLowerCase().startsWith('l.');
  const isRight = label.toLowerCase().startsWith('r.');
  const isInjuredSide =
    injurySide === 'bilateral' ||
    (injurySide === 'left'  && isLeft) ||
    (injurySide === 'right' && isRight);

  // "Injured" badge only on the joint that matches the injury's primary joint
  // e.g. for ACL Tear (knee), only show on L/R Knee — not Shoulder or Elbow
  const isPrimaryInjuredJoint = isInjuredSide &&
    (primaryJoint ? label.toLowerCase().includes(primaryJoint.toLowerCase()) : true);

  const sideAccent = injurySide === 'left' ? '#60a5fa' : injurySide === 'right' ? '#f97316' : '#a78bfa';

  return (
    <div style={{ marginBottom: 14, padding: isInjuredSide ? '6px 8px' : '0', borderRadius: 8, background: isInjuredSide ? `${sideAccent}08` : 'transparent', border: isInjuredSide ? `1px solid ${sideAccent}22` : '1px solid transparent' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {isPrimaryInjuredJoint && <div style={{ width: 6, height: 6, borderRadius: '50%', background: sideAccent, boxShadow: `0 0 4px ${sideAccent}` }} />}
          <span style={{ fontSize: 13, fontWeight: isInjuredSide ? 700 : 500, color: isInjuredSide ? 'var(--text-primary)' : '#e2e8f0' }}>{label}</span>
          {isPrimaryInjuredJoint && <span style={{ fontSize: 9, color: sideAccent, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>injured</span>}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {angle !== undefined && (
            <span style={{ fontSize: 11, color: '#64748b' }}>{angle}° / {targetAngle}°</span>
          )}
          <span style={{ fontSize: 14, fontWeight: 700, color: hex }}>{percentage}%</span>
        </div>
      </div>

      {/* Block progress bar */}
      <div style={{ display: 'flex', gap: 2, marginBottom: showDetails ? 4 : 0 }}>
        {'█'.repeat(filled).split('').map((_, i) => (
          <div key={i} style={{ flex: 1, height: 8, borderRadius: 2, background: hex, boxShadow: `0 0 4px ${hex}66`, transition: `width 0.4s ease ${i * 0.03}s` }} />
        ))}
        {'░'.repeat(empty).split('').map((_, i) => (
          <div key={i} style={{ flex: 1, height: 8, borderRadius: 2, background: 'rgba(255,255,255,0.07)' }} />
        ))}
      </div>
    </div>
  );
}

interface JointScoreListProps {
  scores: JointScore[];
}

export function JointScoreList({ scores }: JointScoreListProps) {
  if (!scores.length) return (
    <div style={{ textAlign: 'center', padding: '20px 0', color: '#475569', fontSize: 13 }}>
      No assessment data — start a tracking session
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      {scores.map(score => {
        const hex = getColorHex(score.color);
        const emoji = score.color === 'green' ? '🟢' : score.color === 'yellow' ? '🟡' : score.color === 'orange' ? '🟠' : '🔴';
        return (
          <div key={score.name} style={{
            display: 'flex', alignItems: 'center', gap: 10,
            padding: '8px 10px', borderRadius: 8,
            background: `${hex}0a`,
            border: `1px solid ${hex}20`,
            transition: 'all 0.2s',
          }}>
            <span style={{ fontSize: 14 }}>{emoji}</span>
            <span style={{ flex: 1, fontSize: 13, fontWeight: 500, color: '#e2e8f0' }}>{score.name}</span>
            <span style={{ fontSize: 12, color: '#64748b' }}>{score.angle}° / {score.targetAngle}°</span>
            <div style={{ width: 48, textAlign: 'right' }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: hex }}>{score.percentage}%</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
