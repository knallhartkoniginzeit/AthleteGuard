'use client';
import { JointScore, getColorHex, getColorGlow } from '@/lib/types';
import { InjurySide } from '@/lib/mockData';

interface JointHeatmapProps {
  scores: JointScore[];
  showLabels?: boolean;
  injurySide?: InjurySide;
}

const BODY_LAYOUT = [
  { id: 'head', x: 50, y: 6, radius: 7, label: 'Head', scoreKey: null, side: null },
  { id: 'left_shoulder', x: 32, y: 20, radius: 5.5, label: 'L. Shoulder', scoreKey: 'L. Shoulder', side: 'left' },
  { id: 'right_shoulder', x: 68, y: 20, radius: 5.5, label: 'R. Shoulder', scoreKey: 'R. Shoulder', side: 'right' },
  { id: 'left_elbow', x: 24, y: 36, radius: 5, label: 'L. Elbow', scoreKey: 'L. Elbow', side: 'left' },
  { id: 'right_elbow', x: 76, y: 36, radius: 5, label: 'R. Elbow', scoreKey: 'R. Elbow', side: 'right' },
  { id: 'left_wrist',  x: 19, y: 50, radius: 5.5, label: 'L. Wrist', scoreKey: 'L. Wrist', side: 'left' },
  { id: 'right_wrist', x: 81, y: 50, radius: 5.5, label: 'R. Wrist', scoreKey: 'R. Wrist', side: 'right' },
  { id: 'left_hip', x: 38, y: 54, radius: 5.5, label: 'L. Hip', scoreKey: 'L. Hip', side: 'left' },
  { id: 'right_hip', x: 62, y: 54, radius: 5.5, label: 'R. Hip', scoreKey: 'R. Hip', side: 'right' },
  { id: 'left_knee', x: 38, y: 72, radius: 6, label: 'L. Knee', scoreKey: 'L. Knee', side: 'left' },
  { id: 'right_knee', x: 62, y: 72, radius: 6, label: 'R. Knee', scoreKey: 'R. Knee', side: 'right' },
  { id: 'left_ankle', x: 38, y: 88, radius: 4.5, label: 'L. Ankle', scoreKey: 'L. Ankle', side: 'left' },
  { id: 'right_ankle', x: 62, y: 88, radius: 4.5, label: 'R. Ankle', scoreKey: 'R. Ankle', side: 'right' },
];

const CONNECTIONS = [
  ['head', 'left_shoulder'], ['head', 'right_shoulder'],
  ['left_shoulder', 'right_shoulder'],
  ['left_shoulder', 'left_elbow'], ['right_shoulder', 'right_elbow'],
  ['left_elbow', 'left_wrist'], ['right_elbow', 'right_wrist'],
  ['left_shoulder', 'left_hip'], ['right_shoulder', 'right_hip'],
  ['left_hip', 'right_hip'],
  ['left_hip', 'left_knee'], ['right_hip', 'right_knee'],
  ['left_knee', 'left_ankle'], ['right_knee', 'right_ankle'],
];

export default function JointHeatmap({ scores, showLabels = true, injurySide }: JointHeatmapProps) {
  const scoreMap: Record<string, JointScore> = {};
  scores.forEach(s => { scoreMap[s.name] = s; });

  // Decide which side gets the injury ring accent
  const injuredSideColor = injurySide === 'left' ? '#60a5fa' : injurySide === 'right' ? '#f97316' : '#a78bfa';

  const isInjuredNode = (side: string | null) => {
    if (!injurySide || !side) return false;
    return injurySide === 'bilateral' ? true : side === injurySide;
  };

  const getNodeData = (node: typeof BODY_LAYOUT[0]) => {
    if (!node.scoreKey || !scoreMap[node.scoreKey]) {
      return { color: '#374151', glow: 'none', pct: null };
    }
    const score = scoreMap[node.scoreKey];
    return { color: getColorHex(score.color), glow: getColorGlow(score.color), pct: score.percentage };
  };

  const getNodePos = (id: string) => BODY_LAYOUT.find(n => n.id === id);

  const getConnectionColor = (fromId: string, toId: string) => {
    const from = BODY_LAYOUT.find(n => n.id === fromId);
    const to = BODY_LAYOUT.find(n => n.id === toId);
    if (!from || !to) return '#374151';
    const fromScore = from.scoreKey ? scoreMap[from.scoreKey] : null;
    const toScore = to.scoreKey ? scoreMap[to.scoreKey] : null;
    if (fromScore && toScore) {
      const minPct = Math.min(fromScore.percentage, toScore.percentage);
      if (minPct >= 85) return '#22c55e';
      if (minPct >= 70) return '#eab308';
      if (minPct >= 50) return '#f97316';
      return '#ef4444';
    }
    if (fromScore) return getColorHex(fromScore.color);
    if (toScore) return getColorHex(toScore.color);
    return '#374151';
  };

  return (
    <div style={{ position: 'relative', width: '100%', maxWidth: 240, margin: '0 auto' }}>
      {/* Side labels */}
      {injurySide && (
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, marginBottom: 4, padding: '0 4px' }}>
          <span style={{ color: injurySide === 'left' || injurySide === 'bilateral' ? '#60a5fa' : '#374151', fontWeight: 700 }}>
            ◀ Left {(injurySide === 'left' || injurySide === 'bilateral') ? '(injured)' : ''}
          </span>
          <span style={{ color: injurySide === 'right' || injurySide === 'bilateral' ? '#f97316' : '#374151', fontWeight: 700 }}>
            {(injurySide === 'right' || injurySide === 'bilateral') ? '(injured)' : ''} Right ▶
          </span>
        </div>
      )}

      <svg viewBox="0 0 100 100" style={{ width: '100%', overflow: 'visible' }}>
        {/* Injury side highlight strip */}
        {injurySide && injurySide !== 'bilateral' && (
          <rect
            x={injurySide === 'left' ? 0 : 50}
            y={0} width={50} height={100}
            fill={injuredSideColor} opacity={0.05} rx={4}
          />
        )}
        {injurySide === 'bilateral' && (
          <rect x={0} y={0} width={100} height={100} fill={injuredSideColor} opacity={0.04} rx={4} />
        )}

        {/* Ghost healthy skeleton (green dotted) */}
        {CONNECTIONS.map(([fromId, toId]) => {
          const from = getNodePos(fromId);
          const to = getNodePos(toId);
          if (!from || !to) return null;
          return (
            <line key={`ghost-${fromId}-${toId}`}
              x1={from.x} y1={from.y + 3} x2={to.x} y2={to.y + 3}
              stroke="#22c55e" strokeWidth={0.6} strokeLinecap="round"
              opacity={0.15} strokeDasharray="2,2"
            />
          );
        })}

        {/* Live connections colored by mobility */}
        {CONNECTIONS.map(([fromId, toId]) => {
          const from = getNodePos(fromId);
          const to = getNodePos(toId);
          if (!from || !to) return null;
          const color = scores.length > 0 ? getConnectionColor(fromId, toId) : '#374151';
          return (
            <line key={`${fromId}-${toId}`}
              x1={from.x} y1={from.y} x2={to.x} y2={to.y}
              stroke={color} strokeWidth={1.2} strokeLinecap="round"
              opacity={0.85} style={{ filter: `drop-shadow(0 0 2px ${color})` }}
            />
          );
        })}

        {/* Nodes */}
        {BODY_LAYOUT.map(node => {
          const { color, glow, pct } = getNodeData(node);
          const injured = isInjuredNode(node.side);
          return (
            <g key={node.id}>
              {/* Injury side outer ring */}
              {injured && (
                <circle cx={node.x} cy={node.y} r={node.radius + 4}
                  fill="none" stroke={injuredSideColor} strokeWidth={1}
                  opacity={0.4} strokeDasharray={node.id === 'head' ? undefined : '2,2'}
                />
              )}
              {/* Glow ring when data present */}
              {pct !== null && (
                <circle cx={node.x} cy={node.y} r={node.radius + 2.5}
                  fill="none" stroke={color} strokeWidth={0.5} opacity={0.3}
                />
              )}
              {/* Main node */}
              <circle cx={node.x} cy={node.y} r={node.radius}
                fill={node.id === 'head' ? '#1e293b' : (scores.length === 0 ? '#374151' : color)}
                stroke={node.id === 'head' ? color : 'none'}
                strokeWidth={node.id === 'head' ? 1.5 : 0}
                style={{ filter: pct !== null ? `drop-shadow(0 0 4px ${glow})` : 'none' }}
              />
              {/* Percentage label inside large nodes */}
              {pct !== null && node.radius >= 5.5 && (
                <text x={node.x} y={node.y + 0.5} textAnchor="middle"
                  dominantBaseline="middle" fill="white" fontSize={3.5}
                  fontWeight="bold" fontFamily="Inter,sans-serif">
                  {pct}%
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {/* Legend */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginTop: 8, flexWrap: 'wrap' }}>
        {[['#22c55e', 'Healthy'], ['#eab308', 'Mild'], ['#f97316', 'Moderate'], ['#ef4444', 'Severe']].map(([c, l]) => (
          <div key={l} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 10, color: '#94a3b8' }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: c, boxShadow: `0 0 4px ${c}` }} />
            {l}
          </div>
        ))}
      </div>
    </div>
  );
}
