'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMobilityStore } from '@/lib/store';
import {
  LayoutDashboard, Activity, Camera, Dumbbell,
  TrendingUp, Brain, Settings, Shield,
  ChevronRight, LogOut, User, Stethoscope, Users, MapPin, Moon, Sun
} from 'lucide-react';

export default function Sidebar() {
  const { activeTab, setActiveTab, athleteName, injuryType, injurySide, aiOnline, userRole, userEmail, logout } = useMobilityStore();
  const router = useRouter();

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  const RoleIcon = userRole === 'doctor' ? Stethoscope : userRole === 'coach' ? Dumbbell : User;
  const roleLabel = userRole === 'doctor' ? 'Medical Staff' : userRole === 'coach' ? 'Coach' : 'Athlete';
  const sideColor = injurySide === 'left' ? '#60a5fa' : injurySide === 'right' ? '#f97316' : '#a78bfa';
  const sideLabel = injurySide === 'left' ? 'Left' : injurySide === 'right' ? 'Right' : 'Bilateral';

  // Base nav items
  const NAV = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, href: '/' },
    { id: 'live-tracking', label: 'Live Tracking', icon: Camera, href: '/tracking' },
    { id: 'exercises', label: 'Exercises', icon: Dumbbell, href: '/exercises' },
    { id: 'progress', label: 'Progress', icon: TrendingUp, href: '/progress' },
    { id: 'predictions', label: 'AI Predictions', icon: Brain, href: '/predictions' },
    { id: 'readiness', label: 'Readiness', icon: Shield, href: '/readiness' },
  ];

  // Doctor/Coach get a roster tab
  const rosterItem = userRole === 'doctor'
    ? { id: 'directory', label: 'Patient Directory', icon: Users, href: '/directory' }
    : userRole === 'coach'
    ? { id: 'directory', label: 'Athletes', icon: Users, href: '/directory' }
    : null;

  const allNav = rosterItem ? [NAV[0], rosterItem, ...NAV.slice(1)] : NAV;

  return (
    <aside className="sidebar">
      {/* Logo */}
      <div style={{ padding: '20px 16px 12px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 16px rgba(99,102,241,0.4)' }}>
            <Activity size={18} color="white" />
          </div>
          <div>
            <div style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700, fontSize: 15, color: 'var(--text-primary)' }}>
              AthleteGuard
            </div>
            <div style={{ fontSize: 10, color: '#6366f1', fontWeight: 600, letterSpacing: '0.1em' }}>AI</div>
          </div>
        </div>

        {/* AI status & Role badge */}
        <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: aiOnline ? '#4ade80' : '#f97316' }}>
            <div style={{ width: 6, height: 6, borderRadius: '50%', background: aiOnline ? '#22c55e' : '#f97316', animation: aiOnline ? 'pulse-green 2s infinite' : 'none' }} />
            {aiOnline ? 'AI Online' : 'AI Offline'}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, background: 'rgba(255,255,255,0.06)', padding: '2px 8px', borderRadius: 10, fontSize: 10, color: '#94a3b8' }}>
            <RoleIcon size={10} /> {roleLabel}
          </div>
        </div>
      </div>

      {/* Active athlete card */}
      <div style={{ padding: '12px 16px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <div style={{ background: 'rgba(99,102,241,0.08)', borderRadius: 10, padding: '10px 12px', border: '1px solid rgba(99,102,241,0.15)' }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
            {userRole === 'athlete' ? athleteName : `${athleteName}`}
          </div>
          <div style={{ fontSize: 11, color: '#818cf8', marginTop: 2 }}>{injuryType}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 4, fontSize: 10, color: sideColor }}>
            <MapPin size={9} />
            {sideLabel} side
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '8px 0', overflowY: 'auto' }}>
        {allNav.map(({ id, label, icon: Icon, href }) => (
          <Link
            key={id}
            href={href}
            className={`sidebar-link ${activeTab === id ? 'active' : ''}`}
            onClick={() => setActiveTab(id)}
          >
            <Icon size={16} />
            <span style={{ flex: 1 }}>{label}</span>
            {activeTab === id && <ChevronRight size={12} style={{ opacity: 0.5 }} />}
          </Link>
        ))}
      </nav>

      {/* Settings & Logout */}
      <div style={{ padding: '8px 0', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
        <button className="sidebar-link" onClick={() => useMobilityStore.getState().setTheme(useMobilityStore.getState().theme === 'dark' ? 'light' : 'dark')}
          style={{ width: '100%', background: 'none', border: 'none', textAlign: 'left', cursor: 'pointer' }}>
          {useMobilityStore.getState().theme === 'dark' ? <Moon size={16} /> : <Sun size={16} />}
          <span>{useMobilityStore.getState().theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
        </button>
        <Link href="/settings" className={`sidebar-link ${activeTab === 'settings' ? 'active' : ''}`} onClick={() => setActiveTab('settings')}>
          <Settings size={16} />
          <span>Settings</span>
        </Link>
        <button className="sidebar-link" onClick={handleLogout}
          style={{ width: '100%', background: 'none', border: 'none', textAlign: 'left', marginTop: 4, color: '#ef4444', cursor: 'pointer' }}>
          <LogOut size={16} />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
