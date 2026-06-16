'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useMobilityStore } from '@/lib/store';
import { Activity, Shield, Stethoscope, User, Dumbbell, ChevronRight, AlertTriangle } from 'lucide-react';

const DEMO_ACCOUNTS = [
  { role: 'athlete', email: 'athlete@guard.ai', pass: 'demo123', icon: User, label: 'Athlete' },
  { role: 'doctor', email: 'dr.smith@guard.ai', pass: 'demo123', icon: Stethoscope, label: 'Doctor' },
  { role: 'coach', email: 'coach.taylor@guard.ai', pass: 'demo123', icon: Dumbbell, label: 'Coach' },
];

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { login, isAuthenticated } = useMobilityStore();

  useEffect(() => {
    if (isAuthenticated) {
      router.push('/');
    }
  }, [isAuthenticated, router]);

  const handleQuickFill = (acc: typeof DEMO_ACCOUNTS[0]) => {
    setEmail(acc.email);
    setPassword(acc.pass);
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 800));

    // Simple validation for demo
    const account = DEMO_ACCOUNTS.find(a => a.email === email && a.pass === password);
    if (account) {
      login(account.email, account.role as 'athlete' | 'doctor' | 'coach');
      router.push('/');
    } else {
      setError('Invalid email or password. Please use a demo account.');
    }
    setLoading(false);
  };

  if (isAuthenticated) return null; // Prevent flash before redirect

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-primary)', padding: 20 }}>
      {/* Animated background elements */}
      <div style={{ position: 'absolute', top: '10%', left: '10%', width: 300, height: 300, background: 'rgba(99,102,241,0.1)', filter: 'blur(80px)', borderRadius: '50%' }} />
      <div style={{ position: 'absolute', bottom: '10%', right: '10%', width: 300, height: 300, background: 'rgba(139,92,246,0.1)', filter: 'blur(80px)', borderRadius: '50%' }} />

      <div className="glass" style={{ width: '100%', maxWidth: 440, padding: '40px 32px', position: 'relative', zIndex: 10 }}>
        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, marginBottom: 32 }}>
          <div style={{
            width: 48, height: 48, borderRadius: 14,
            background: 'linear-gradient(135deg,#6366f1,#8b5cf6)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 0 24px rgba(99,102,241,0.5)',
          }}>
            <Activity size={24} color="white" />
          </div>
          <div>
            <div style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 800, fontSize: 24, color: '#f1f5f9' }}>
              AthleteGuard<span style={{ color: '#6366f1' }}>.AI</span>
            </div>
            <div style={{ fontSize: 12, color: '#94a3b8', fontWeight: 500, letterSpacing: '0.05em' }}>
              Intelligent Mobility Tracking
            </div>
          </div>
        </div>

        {/* Demo Quick Select */}
        <div style={{ marginBottom: 24 }}>
          <div style={{ fontSize: 11, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 12, textAlign: 'center' }}>
            Select a Demo Role
          </div>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
            {DEMO_ACCOUNTS.map(acc => {
              const Icon = acc.icon;
              return (
                <button
                  key={acc.role}
                  type="button"
                  onClick={() => handleQuickFill(acc)}
                  style={{
                    flex: 1, background: email === acc.email ? 'rgba(99,102,241,0.15)' : 'rgba(255,255,255,0.03)',
                    border: `1px solid ${email === acc.email ? 'rgba(99,102,241,0.5)' : 'rgba(255,255,255,0.08)'}`,
                    borderRadius: 10, padding: '12px 0',
                    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
                    color: email === acc.email ? '#818cf8' : '#94a3b8',
                    cursor: 'pointer', transition: 'all 0.2s'
                  }}
                  onMouseOver={e => e.currentTarget.style.background = 'rgba(255,255,255,0.06)'}
                  onMouseOut={e => e.currentTarget.style.background = email === acc.email ? 'rgba(99,102,241,0.15)' : 'rgba(255,255,255,0.03)'}
                >
                  <Icon size={18} />
                  <span style={{ fontSize: 12, fontWeight: 600 }}>{acc.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ height: 1, background: 'rgba(255,255,255,0.08)', margin: '24px 0' }} />

        {error && (
          <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', color: '#f87171', padding: '10px 14px', borderRadius: 8, fontSize: 13, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
            <AlertTriangle size={14} /> {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label style={{ display: 'block', fontSize: 12, color: '#94a3b8', marginBottom: 6, fontWeight: 500 }}>Email Address</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              style={{
                width: '100%', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)',
                padding: '12px 14px', borderRadius: 10, color: '#f1f5f9', outline: 'none', fontSize: 14,
                transition: 'border-color 0.2s'
              }}
              onFocus={e => e.target.style.borderColor = '#6366f1'}
              onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.1)'}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 12, color: '#94a3b8', marginBottom: 6, fontWeight: 500 }}>Password</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              style={{
                width: '100%', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)',
                padding: '12px 14px', borderRadius: 10, color: '#f1f5f9', outline: 'none', fontSize: 14,
                transition: 'border-color 0.2s'
              }}
              onFocus={e => e.target.style.borderColor = '#6366f1'}
              onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.1)'}
            />
          </div>
          <button
            type="submit"
            className="btn-primary"
            disabled={loading}
            style={{ marginTop: 8, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8, padding: '14px 20px', fontSize: 15 }}
          >
            {loading ? 'Authenticating...' : 'Sign In'}
            {!loading && <ChevronRight size={16} />}
          </button>
        </form>

        <div style={{ marginTop: 24, textAlign: 'center', fontSize: 12, color: '#64748b', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
          <Shield size={12} /> Secure login managed by AthleteGuard
        </div>
      </div>
    </div>
  );
}
