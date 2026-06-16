'use client';
import { useEffect } from 'react';
import Sidebar from '@/components/Sidebar';
import { useMobilityStore } from '@/lib/store';
import { TrendingUp, Calendar, BarChart2, Activity } from 'lucide-react';
import { getColorHex, getMobilityColor } from '@/lib/types';

function ProgressChart({ history }: { history: any[] }) {
  if (history.length < 2) return (
    <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)', fontSize: 13 }}>
      Complete at least 2 assessments to see progress chart
    </div>
  );

  const recent = [...history].reverse().slice(0, 30);
  const maxVal = 100;

  return (
    <div>
      <div style={{ display: 'flex', gap: 3, alignItems: 'flex-end', height: 120, padding: '0 4px' }}>
        {recent.map((a, i) => {
          const h = Math.max(6, (a.mobility_percentage / maxVal) * 120);
          const c = getColorHex(getMobilityColor(a.mobility_percentage));
          const isLast = i === recent.length - 1;
          return (
            <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, position: 'relative' }}>
              {isLast && (
                <div style={{ position: 'absolute', bottom: h + 4, fontSize: 10, fontWeight: 700, color: c, whiteSpace: 'nowrap' }}>
                  {Math.round(a.mobility_percentage)}%
                </div>
              )}
              <div style={{ position: 'relative', width: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', height: 120 }}>
                <div
                  title={`Session ${i + 1}: ${Math.round(a.mobility_percentage)}%`}
                  style={{ width: '100%', height: h, background: isLast ? c : `${c}bb`, borderRadius: '3px 3px 0 0', boxShadow: isLast ? `0 0 10px ${c}88` : 'none', cursor: 'default', transition: 'height 0.3s' }}
                />
              </div>
            </div>
          );
        })}
      </div>
      {/* X-axis */}
      <div style={{ height: 1, background: 'rgba(255,255,255,0.08)', margin: '0 4px' }} />
      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 4px 0', fontSize: 10, color: 'var(--text-muted)' }}>
        <span>Session 1</span>
        <span>Session {recent.length}</span>
      </div>
    </div>
  );
}

function TrendIndicator({ history }: { history: any[] }) {
  if (history.length < 3) return null;
  const recent = history.slice(0, 3).map(h => h.mobility_percentage);
  const oldest = history[history.length - 1].mobility_percentage;
  const latest = history[0].mobility_percentage;
  const change = latest - oldest;
  const avgRecent = recent.reduce((a, b) => a + b, 0) / 3;
  const trend = avgRecent > (history[3]?.mobility_percentage ?? 0) ? 'up' : 'down';

  return (
    <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
      {[
        { label: 'Total Improvement', val: `${change > 0 ? '+' : ''}${Math.round(change)}%`, color: change >= 0 ? '#22c55e' : '#ef4444' },
        { label: 'Latest Score', val: `${Math.round(latest)}%`, color: getColorHex(getMobilityColor(latest)) },
        { label: 'Starting Score', val: `${Math.round(oldest)}%`, color: getColorHex(getMobilityColor(oldest)) },
        { label: 'Trend (3 sessions)', val: trend === 'up' ? '↑ Improving' : '↓ Declining', color: trend === 'up' ? '#22c55e' : '#f97316' },
      ].map(({ label, val, color }) => (
        <div key={label} style={{ background: 'rgba(255,255,255,0.04)', borderRadius: 10, padding: '12px 16px', minWidth: 120, flex: 1 }}>
          <div style={{ fontSize: 10, color: 'var(--text-muted)', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</div>
          <div style={{ fontSize: 20, fontWeight: 800, color, fontFamily: "'Space Grotesk',sans-serif" }}>{val}</div>
        </div>
      ))}
    </div>
  );
}

export default function ProgressPage() {
  const store = useMobilityStore();

  useEffect(() => { store.setActiveTab('progress'); }, []);

  const history = store.mobilityHistory;

  // Build per-metric history for secondary charts
  const metricHistory = history.slice(0, 20).reverse().map((h, i) => ({
    session: i + 1,
    mobility: h.mobility_percentage,
    symmetry: h.symmetry_score,
    stability: h.stability_score,
    gait: h.gait_score,
  }));

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg-primary)' }}>
      <Sidebar />
      <main className="main-content" style={{ flex: 1 }}>
        <div style={{ marginBottom: 20 }}>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)', fontFamily: "'Space Grotesk',sans-serif", display: 'flex', alignItems: 'center', gap: 8 }}>
            <TrendingUp size={22} color="#6366f1" /> Progress Tracking
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginTop: 2 }}>
            {store.athleteName} · {store.injuryType} · {history.length} sessions recorded
          </p>
        </div>

        {/* Trend summary */}
        {history.length >= 2 && (
          <div className="glass" style={{ padding: 20, marginBottom: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
              <Activity size={16} color="#6366f1" />
              <span style={{ fontWeight: 700, fontSize: 15, color: 'var(--text-primary)' }}>Recovery Trend</span>
            </div>
            <TrendIndicator history={history} />
          </div>
        )}

        {/* Main mobility progress chart */}
        <div className="glass" style={{ padding: 20, marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <BarChart2 size={16} color="#6366f1" />
            <span style={{ fontWeight: 700, fontSize: 15, color: 'var(--text-primary)' }}>Overall Mobility — Session History</span>
            <span style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--text-muted)' }}>{history.length} sessions</span>
          </div>
          <ProgressChart history={history} />
        </div>

        {/* Per-metric breakdown */}
        {metricHistory.length > 1 && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16, marginBottom: 20 }}>
            {[
              { key: 'symmetry', label: 'Symmetry Score', color: '#a78bfa' },
              { key: 'stability', label: 'Stability Score', color: '#60a5fa' },
              { key: 'gait', label: 'Gait Score', color: '#22c55e' },
            ].map(({ key, label, color }) => (
              <div key={key} className="glass" style={{ padding: 16 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 12, display: 'flex', justifyContent: 'space-between' }}>
                  {label}
                  <span style={{ color, fontFamily: "'Space Grotesk',sans-serif" }}>
                    {Math.round(metricHistory[metricHistory.length - 1][key as keyof typeof metricHistory[0]] as number)}%
                  </span>
                </div>
                <div style={{ display: 'flex', gap: 2, alignItems: 'flex-end', height: 60 }}>
                  {metricHistory.map((m, i) => {
                    const val = m[key as keyof typeof m] as number;
                    const h = Math.max(4, (val / 100) * 60);
                    return (
                      <div key={i} style={{ flex: 1, height: h, background: `${color}${i === metricHistory.length - 1 ? 'ff' : '88'}`, borderRadius: '2px 2px 0 0', boxShadow: i === metricHistory.length - 1 ? `0 0 8px ${color}66` : 'none' }} title={`${Math.round(val)}%`} />
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Session log table */}
        {history.length > 0 && (
          <div className="glass" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
              <Calendar size={16} color="#6366f1" />
              <span style={{ fontWeight: 700, fontSize: 15, color: 'var(--text-primary)' }}>Session Log</span>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                    {['Session', 'Mobility', 'Symmetry', 'Stability', 'Gait', 'ROM (°)'].map(h => (
                      <th key={h} style={{ textAlign: 'left', padding: '8px 12px', fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {history.slice(0, 15).map((row, i) => {
                    const c = getColorHex(getMobilityColor(row.mobility_percentage));
                    return (
                      <tr key={i} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                        <td style={{ padding: '8px 12px', color: 'var(--text-muted)', fontSize: 12 }}>#{history.length - i}</td>
                        <td style={{ padding: '8px 12px', fontWeight: 700, color: c }}>{Math.round(row.mobility_percentage)}%</td>
                        <td style={{ padding: '8px 12px', color: 'var(--text-secondary)' }}>{Math.round(row.symmetry_score)}%</td>
                        <td style={{ padding: '8px 12px', color: 'var(--text-secondary)' }}>{Math.round(row.stability_score)}%</td>
                        <td style={{ padding: '8px 12px', color: 'var(--text-secondary)' }}>{Math.round(row.gait_score)}%</td>
                        <td style={{ padding: '8px 12px', color: 'var(--text-secondary)' }}>{Math.round(row.rom)}°</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {history.length === 0 && (
          <div className="glass" style={{ padding: 40, textAlign: 'center' }}>
            <TrendingUp size={40} color="#374151" style={{ margin: '0 auto 16px' }} />
            <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8 }}>No session history yet</div>
            <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>Run an assessment from the Dashboard to start tracking progress.</p>
          </div>
        )}
      </main>
    </div>
  );
}
