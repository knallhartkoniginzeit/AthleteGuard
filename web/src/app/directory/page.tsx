'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import { useMobilityStore } from '@/lib/store';
import { Users, Stethoscope, Dumbbell, MapPin, Calendar, Activity, ChevronRight, Search, Plus, UserPlus, X } from 'lucide-react';
import { getColorHex, getMobilityColor } from '@/lib/types';
import { useState } from 'react';

const SIDE_LABEL: Record<string, string> = { left: '◀ Left', right: 'Right ▶', bilateral: '⟺ Both' };
const SIDE_COLOR: Record<string, string> = { left: '#60a5fa', right: '#f97316', bilateral: '#a78bfa' };

const SEVERITY_COLOR: Record<string, string> = {
  mild: '#22c55e',
  moderate: '#eab308',
  severe: '#ef4444',
};

function AthleteCard({ athlete, onSelect, isActive, isDoctor, onAssignCoach }: { athlete: any; onSelect: () => void; isActive: boolean, isDoctor: boolean, onAssignCoach: (id: string) => void }) {
  const latestMob = athlete.mobilityHistory?.[0]?.mobility_percentage ?? 0;
  const mobColor = getColorHex(getMobilityColor(latestMob));
  const sideColor = SIDE_COLOR[athlete.injurySide] || '#6366f1';
  const sevColor = SEVERITY_COLOR[athlete.severity] || '#6366f1';

  return (
    <div
      onClick={onSelect}
      className="glass"
      style={{
        padding: 0,
        cursor: 'pointer',
        borderWidth: 1,
        borderStyle: 'solid',
        borderColor: isActive ? '#6366f1' : 'var(--border)',
        background: isActive ? 'rgba(99,102,241,0.08)' : undefined,
        transition: 'all 0.2s',
        position: 'relative',
        overflow: 'hidden',
      }}
      onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = 'rgba(255,255,255,0.04)'; }}
      onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = ''; }}
    >
      <div style={{ padding: 20, boxShadow: `inset 4px 0 0 ${mobColor}` }}>
      {isActive && (
        <div style={{ position: 'absolute', top: 8, right: 8, fontSize: 10, background: '#6366f1', color: 'white', padding: '2px 8px', borderRadius: 20, fontWeight: 700 }}>
          VIEWING
        </div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12, gap: 8 }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 2 }}>{athlete.name}</div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{athlete.sport} · Age {athlete.ageYears}</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 24, fontWeight: 900, color: mobColor, fontFamily: "'Space Grotesk',sans-serif", lineHeight: 1 }}>
            {latestMob > 0 ? `${Math.round(latestMob)}%` : '--'}
          </div>
          <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>mobility</div>
        </div>
      </div>

      {/* Injury info */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
        <span style={{ fontSize: 11, background: 'rgba(99,102,241,0.1)', color: '#818cf8', padding: '3px 8px', borderRadius: 20, fontWeight: 600 }}>
          {athlete.injuryType}
        </span>
        <span style={{ fontSize: 11, background: `${sideColor}15`, color: sideColor, padding: '3px 8px', borderRadius: 20, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 3 }}>
          <MapPin size={9} /> {SIDE_LABEL[athlete.injurySide]}
        </span>
        <span style={{ fontSize: 11, background: `${sevColor}15`, color: sevColor, padding: '3px 8px', borderRadius: 20, fontWeight: 600, textTransform: 'capitalize' }}>
          {athlete.severity}
        </span>
      </div>

      {/* Mini progress bar */}
      <div style={{ marginBottom: 10 }}>
        <div style={{ height: 6, borderRadius: 3, background: 'rgba(255,255,255,0.07)', overflow: 'hidden' }}>
          <div style={{ height: '100%', width: `${latestMob}%`, background: `linear-gradient(90deg, ${mobColor}88, ${mobColor})`, borderRadius: 3, transition: 'width 0.5s' }} />
        </div>
      </div>

      {/* Stats row */}
      <div style={{ display: 'flex', gap: 12, fontSize: 11, color: 'var(--text-muted)', alignItems: 'center', marginBottom: 8 }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
          <Calendar size={10} /> Day {athlete.daysSinceInjury}
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
          <Activity size={10} /> {athlete.mobilityHistory?.length ?? 0} sessions
        </span>
      </div>
      
      {/* Emails */}
      <div style={{ fontSize: 10, color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 8 }}>
        <div>Athlete Login: <span style={{ color: '#94a3b8' }}>{athlete.email}</span></div>
        {athlete.coachEmail && <div>Coach Login: <span style={{ color: '#94a3b8' }}>{athlete.coachEmail}</span></div>}
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          {isDoctor && (
            <button
              onClick={(e) => { e.stopPropagation(); onAssignCoach(athlete.id); }}
              style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', borderRadius: 6, padding: '4px 8px', fontSize: 10, color: 'var(--text-primary)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}
            >
              <UserPlus size={10} /> Coach
            </button>
          )}
          <span style={{ color: '#6366f1', display: 'flex', alignItems: 'center', gap: 3, fontWeight: 600 }}>
            View <ChevronRight size={11} />
          </span>
      </div>
      </div>
    </div>
  );
}

export default function DirectoryPage() {
  const store = useMobilityStore();
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [assignCoachId, setAssignCoachId] = useState<string | null>(null);

  // New patient state
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newSport, setNewSport] = useState('Football');
  const [newAge, setNewAge] = useState(25);
  const [newInjury, setNewInjury] = useState('ACL Tear');
  const [newSide, setNewSide] = useState<'left'|'right'|'bilateral'>('left');
  const [formCoachEmail, setFormCoachEmail] = useState('');
  
  // Assign coach state
  const [coachEmail, setCoachEmail] = useState('');

  useEffect(() => { store.setActiveTab('directory'); }, []);

  const athletes = store.assignedAthletes;
  const isDoctor = store.userRole === 'doctor';
  const isCoach = store.userRole === 'coach';

  const filtered = athletes.filter(a =>
    a.name.toLowerCase().includes(search.toLowerCase()) ||
    a.injuryType.toLowerCase().includes(search.toLowerCase()) ||
    a.sport.toLowerCase().includes(search.toLowerCase())
  );

  const handleSelect = (athleteId: string) => {
    store.switchToAthlete(athleteId);
    router.push('/');
  };

  // Summary stats
  const avgMob = athletes.length
    ? Math.round(athletes.reduce((acc, a) => acc + (a.mobilityHistory[0]?.mobility_percentage ?? 0), 0) / athletes.length)
    : 0;
  const highRisk = athletes.filter(a => a.reinjuryRisk?.risk_level === 'high').length;
  const readyToReturn = athletes.filter(a => (a.mobilityHistory[0]?.mobility_percentage ?? 0) >= 85).length;

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg-primary)' }}>
      <Sidebar />
      <main className="main-content" style={{ flex: 1 }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)', fontFamily: "'Space Grotesk',sans-serif", display: 'flex', alignItems: 'center', gap: 10 }}>
              {isDoctor ? <Stethoscope size={22} color="#6366f1" /> : <Dumbbell size={22} color="#6366f1" />}
              {isDoctor ? 'Patient Directory' : 'Athletes'}
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginTop: 2 }}>
              {store.userEmail} · {athletes.length} {isDoctor ? 'patient' : 'athlete'}{athletes.length !== 1 ? 's' : ''} assigned
            </p>
          </div>

          {/* Search and actions */}
          <div style={{ display: 'flex', gap: 12 }}>
            <div style={{ position: 'relative' }}>
              <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                type="text"
                placeholder="Search name, injury, sport…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                style={{ paddingLeft: 32, paddingRight: 12, paddingTop: 8, paddingBottom: 8, background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13, outline: 'none', width: 240 }}
              />
            </div>
            {isDoctor && (
              <button
                onClick={() => setShowAddModal(true)}
                className="btn-primary"
                style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', fontSize: 13 }}
              >
                <Plus size={16} /> New Patient
              </button>
            )}
            <button
              onClick={() => { store.logout(); router.push('/login'); }}
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', fontSize: 13, background: 'rgba(239,68,68,0.1)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 8, cursor: 'pointer', fontWeight: 600 }}
            >
              Sign Out
            </button>
          </div>
        </div>

        {/* Summary bar */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 24 }}>
          {[
            { label: isDoctor ? 'Total Patients' : 'Total Athletes', val: athletes.length, color: '#6366f1', icon: <Users size={16} /> },
            { label: 'Avg. Mobility', val: `${avgMob}%`, color: getColorHex(getMobilityColor(avgMob)), icon: <Activity size={16} /> },
            { label: 'High Risk', val: highRisk, color: highRisk > 0 ? '#ef4444' : '#22c55e', icon: <Activity size={16} /> },
            { label: 'Return-Ready', val: readyToReturn, color: '#22c55e', icon: <Activity size={16} /> },
          ].map(({ label, val, color, icon }) => (
            <div key={label} className="glass" style={{ padding: 16, borderTop: `3px solid ${color}` }}>
              <div style={{ color, marginBottom: 6 }}>{icon}</div>
              <div style={{ fontSize: 24, fontWeight: 900, color, fontFamily: "'Space Grotesk',sans-serif" }}>{val}</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>{label}</div>
            </div>
          ))}
        </div>

        {/* Athlete grid */}
        {filtered.length === 0 ? (
          <div className="glass" style={{ padding: 40, textAlign: 'center' }}>
            <Users size={40} color="#374151" style={{ margin: '0 auto 16px' }} />
            <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8 }}>No matches found</div>
            <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>Try a different search term</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 16 }}>
            {filtered.map((a, i) => (
              <AthleteCard
                key={a.id + '-' + i}
                athlete={a}
                onSelect={() => handleSelect(a.id)}
                isActive={a.id === store.activeAthleteId}
                isDoctor={isDoctor}
                onAssignCoach={setAssignCoachId}
              />
            ))}
          </div>
        )}

        {/* Modals */}
        {showAddModal && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div className="glass" style={{ padding: 24, width: 400, borderRadius: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20 }}>
                <h3 style={{ fontSize: 18, fontWeight: 700 }}>Add New Patient</h3>
                <X size={20} cursor="pointer" onClick={() => setShowAddModal(false)} />
              </div>
              <form onSubmit={(e) => {
                e.preventDefault();
                store.addAthlete({
                  name: newName, email: newEmail, sport: newSport, ageYears: newAge,
                  injuryType: newInjury, injurySide: newSide, severity: 'moderate', daysSinceInjury: 0, painLevel: 0, coachEmail: formCoachEmail || undefined
                });
                setShowAddModal(false);
              }} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <input placeholder="Full Name" required value={newName} onChange={e => setNewName(e.target.value)} style={{ padding: 10, background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', borderRadius: 8, color: 'white', outline: 'none' }} />
                <div style={{ display: 'flex', gap: 12 }}>
                  <input type="email" placeholder="Athlete Login Email" required value={newEmail} onChange={e => setNewEmail(e.target.value)} style={{ flex: 1, padding: 10, background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', borderRadius: 8, color: 'white', outline: 'none' }} />
                  <input type="email" placeholder="Coach Email (Optional)" value={formCoachEmail} onChange={e => setFormCoachEmail(e.target.value)} style={{ flex: 1, padding: 10, background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', borderRadius: 8, color: 'white', outline: 'none' }} />
                </div>
                <div style={{ display: 'flex', gap: 12 }}>
                  <input type="number" placeholder="Age" required value={newAge} onChange={e => setNewAge(Number(e.target.value))} style={{ flex: 1, padding: 10, background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', borderRadius: 8, color: 'white', outline: 'none' }} />
                  <input placeholder="Sport" required value={newSport} onChange={e => setNewSport(e.target.value)} style={{ flex: 2, padding: 10, background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', borderRadius: 8, color: 'white', outline: 'none' }} />
                </div>
                <select value={newInjury} onChange={e => setNewInjury(e.target.value)} style={{ padding: 10, background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', borderRadius: 8, color: 'white', outline: 'none' }}>
                  <option value="ACL Tear">ACL Tear</option>
                  <option value="Hamstring Strain">Hamstring Strain</option>
                  <option value="Rotator Cuff Injury">Rotator Cuff Injury</option>
                  <option value="Ankle Sprain">Ankle Sprain</option>
                  <option value="Wrist Sprain">Wrist Sprain</option>
                </select>
                <select value={newSide} onChange={e => setNewSide(e.target.value as any)} style={{ padding: 10, background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', borderRadius: 8, color: 'white', outline: 'none' }}>
                  <option value="left">Left</option>
                  <option value="right">Right</option>
                  <option value="bilateral">Bilateral</option>
                </select>
                <button type="submit" className="btn-primary" style={{ marginTop: 12 }}>Create Patient</button>
              </form>
            </div>
          </div>
        )}

        {assignCoachId && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div className="glass" style={{ padding: 24, width: 400, borderRadius: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20 }}>
                <h3 style={{ fontSize: 18, fontWeight: 700 }}>Assign Coach</h3>
                <X size={20} cursor="pointer" onClick={() => setAssignCoachId(null)} />
              </div>
              <form onSubmit={(e) => {
                e.preventDefault();
                store.assignCoach(assignCoachId, coachEmail);
                setAssignCoachId(null);
                setCoachEmail('');
              }} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <input type="email" placeholder="Coach's Email" required value={coachEmail} onChange={e => setCoachEmail(e.target.value)} style={{ padding: 10, background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', borderRadius: 8, color: 'white', outline: 'none' }} />
                <button type="submit" className="btn-primary" style={{ marginTop: 12 }}>Assign</button>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
