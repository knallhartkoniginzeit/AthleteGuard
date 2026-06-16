'use client';
import { useEffect, useState } from 'react';
import Sidebar from '@/components/Sidebar';
import { useMobilityStore } from '@/lib/store';
import { Settings as SettingsIcon, User, Save, Moon, Sun } from 'lucide-react';

export default function SettingsPage() {
  const store = useMobilityStore();

  const [name, setName] = useState(store.athleteName);
  const [age, setAge] = useState(store.ageYears);
  const [sport, setSport] = useState(store.sport);
  const [injury, setInjury] = useState(store.injuryType);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    store.setActiveTab('settings');
  }, []);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    store.setAthleteName(name);
    store.setAge(age);
    store.setSport(sport);
    store.setInjuryType(injury);
    
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const toggleTheme = () => {
    store.setTheme(store.theme === 'dark' ? 'light' : 'dark');
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg-primary)', color: 'var(--text-primary)' }}>
      <Sidebar />
      <main className="main-content" style={{ flex: 1 }}>
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)', fontFamily: "'Space Grotesk',sans-serif", display: 'flex', alignItems: 'center', gap: 8 }}>
            <SettingsIcon size={22} color="var(--accent)" /> System Settings
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginTop: 4 }}>
            Manage your account preferences and athlete profile.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: 24, maxWidth: 900 }}>
          {/* Athlete Profile Edit */}
          <div className="glass" style={{ padding: 24 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20 }}>
              <User size={18} color="var(--accent)" />
              <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>Athlete Profile</h2>
            </div>
            
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, color: 'var(--text-secondary)', marginBottom: 6, fontWeight: 600 }}>Full Name</label>
                <input 
                  type="text" value={name} onChange={e => setName(e.target.value)} required
                  style={{ width: '100%', padding: '10px 12px', background: 'rgba(128,128,128,0.05)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', outline: 'none' }}
                />
              </div>
              <div style={{ display: 'flex', gap: 16 }}>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', fontSize: 12, color: 'var(--text-secondary)', marginBottom: 6, fontWeight: 600 }}>Age</label>
                  <input 
                    type="number" value={age} onChange={e => setAge(Number(e.target.value))} required min={10} max={99}
                    style={{ width: '100%', padding: '10px 12px', background: 'rgba(128,128,128,0.05)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', outline: 'none' }}
                  />
                </div>
                <div style={{ flex: 2 }}>
                  <label style={{ display: 'block', fontSize: 12, color: 'var(--text-secondary)', marginBottom: 6, fontWeight: 600 }}>Sport</label>
                  <select 
                    value={sport} onChange={e => setSport(e.target.value)}
                    style={{ width: '100%', padding: '10px 12px', background: 'rgba(128,128,128,0.05)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', outline: 'none' }}
                  >
                    {['Football', 'Basketball', 'Tennis', 'Swimming', 'Running', 'Cycling', 'Soccer', 'General'].map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, color: 'var(--text-secondary)', marginBottom: 6, fontWeight: 600 }}>Primary Injury Focus</label>
                <select 
                  value={injury} onChange={e => setInjury(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px', background: 'rgba(128,128,128,0.05)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', outline: 'none' }}
                >
                  {['ACL Tear', 'Hamstring Strain', 'Rotator Cuff Injury', 'Frozen Shoulder'].map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 12 }}>
                <button type="submit" className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', fontSize: 13 }}>
                  <Save size={14} /> Save Profile
                </button>
                {saved && <span style={{ color: 'var(--mob-green)', fontSize: 12, fontWeight: 600 }}>Profile saved!</span>}
              </div>
            </form>
          </div>


        </div>
      </main>
    </div>
  );
}
