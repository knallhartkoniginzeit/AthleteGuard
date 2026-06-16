'use client';
import { useEffect } from 'react';
import Sidebar from '@/components/Sidebar';
import { useMobilityStore } from '@/lib/store';
import { Dumbbell, Clock, BarChart2, ChevronRight, AlertTriangle, Plus, Edit2, X } from 'lucide-react';
import { ExerciseRecommendation } from '@/lib/mockData';
import { useState } from 'react';

const CATEGORY_COLORS: Record<string, string> = {
  flexibility: '#60a5fa',
  strength: '#f97316',
  balance: '#a78bfa',
  cardio: '#22c55e',
  recovery: '#eab308',
};

const DIFFICULTY_BADGE: Record<string, { color: string; label: string }> = {
  beginner: { color: '#22c55e', label: 'Beginner' },
  intermediate: { color: '#eab308', label: 'Intermediate' },
  advanced: { color: '#ef4444', label: 'Advanced' },
};

function ExerciseCard({ ex, isDoctor, onEdit }: { ex: ExerciseRecommendation, isDoctor: boolean, onEdit: (ex: ExerciseRecommendation) => void }) {
  const catColor = CATEGORY_COLORS[ex.category] || '#6366f1';
  const diff = DIFFICULTY_BADGE[ex.difficulty];

  return (
    <div className="glass" style={{ padding: 20, borderLeft: `3px solid ${catColor}` }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginBottom: 10 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>{ex.name}</div>
            {isDoctor && (
              <button onClick={() => onEdit(ex)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <Edit2 size={12} />
              </button>
            )}
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 10, fontWeight: 700, color: catColor, background: `${catColor}18`, padding: '2px 8px', borderRadius: 20, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              {ex.category}
            </span>
            <span style={{ fontSize: 10, fontWeight: 700, color: diff.color, background: `${diff.color}18`, padding: '2px 8px', borderRadius: 20 }}>
              {diff.label}
            </span>
            <span style={{ fontSize: 10, color: 'var(--text-muted)', padding: '2px 8px', background: 'rgba(255,255,255,0.05)', borderRadius: 20 }}>
              🎯 {ex.targetJoint}
            </span>
          </div>
        </div>
        {/* Sets/Reps */}
        <div style={{ textAlign: 'right', minWidth: 80 }}>
          <div style={{ fontSize: 20, fontWeight: 900, color: catColor, fontFamily: "'Space Grotesk',sans-serif" }}>
            {ex.sets}×{ex.reps}
          </div>
          {ex.duration && <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{ex.duration}</div>}
          {ex.holdTime && <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Hold {ex.holdTime}</div>}
        </div>
      </div>

      {/* Description */}
      <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 12 }}>{ex.description}</p>

      {/* Precautions */}
      {ex.precautions.length > 0 && (
        <div style={{ background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.15)', borderRadius: 8, padding: '8px 12px', marginBottom: 10 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#f87171', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
            <AlertTriangle size={11} /> Precautions
          </div>
          {ex.precautions.map(p => (
            <div key={p} style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 2 }}>• {p}</div>
          ))}
        </div>
      )}

      {/* Progression tip */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#818cf8' }}>
        <ChevronRight size={12} />
        <span><strong>Progress:</strong> {ex.progressionTip}</span>
      </div>
    </div>
  );
}

export default function ExercisesPage() {
  const store = useMobilityStore();
  const [showModal, setShowModal] = useState(false);
  const [editingEx, setEditingEx] = useState<ExerciseRecommendation | null>(null);

  useEffect(() => { store.setActiveTab('exercises'); }, []);

  const exercises = store.exerciseRecommendations || [];
  const hasExercises = exercises.length > 0;
  const isDoctor = store.userRole === 'doctor';

  const handleEdit = (ex: ExerciseRecommendation) => {
    setEditingEx(ex);
    setShowModal(true);
  };

  const grouped = hasExercises
    ? exercises.reduce((acc, ex) => {
        if (!acc[ex.category]) acc[ex.category] = [];
        acc[ex.category].push(ex);
        return acc;
      }, {} as Record<string, ExerciseRecommendation[]>)
    : {};

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg-primary)' }}>
      <Sidebar />
      <main className="main-content" style={{ flex: 1 }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)', fontFamily: "'Space Grotesk',sans-serif", display: 'flex', alignItems: 'center', gap: 8 }}>
              <Dumbbell size={22} color="#6366f1" /> Exercise Recommendations
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginTop: 2 }}>
              {store.athleteName} · {store.injuryType} · {store.injurySide === 'left' ? 'Left' : store.injurySide === 'right' ? 'Right' : 'Bilateral'} Side
            </p>
          </div>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            {Object.entries(CATEGORY_COLORS).map(([cat, color]) => (
              hasExercises && grouped[cat] ? (
                <div key={cat} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: color }} />
                  {grouped[cat].length} {cat}
                </div>
              ) : null
            ))}
            {isDoctor && (
              <button onClick={() => { setEditingEx(null); setShowModal(true); }} className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', fontSize: 12 }}>
                <Plus size={14} /> Add
              </button>
            )}
          </div>
        </div>

        {!hasExercises ? (
          <div className="glass" style={{ padding: 40, textAlign: 'center' }}>
            <Dumbbell size={40} color="#374151" style={{ margin: '0 auto 16px' }} />
            <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8 }}>No exercises yet</div>
            <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginBottom: 20 }}>
              Run an assessment from the Dashboard to get personalized exercise recommendations based on your mobility data.
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
            {/* Summary stats */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
              {[
                { label: 'Total Exercises', val: exercises.length, color: '#6366f1', icon: <Dumbbell size={16} /> },
                { label: 'Sets/Session', val: exercises.reduce((a, e) => a + e.sets, 0), color: '#f97316', icon: <BarChart2 size={16} /> },
                { label: 'Categories', val: Object.keys(grouped).length, color: '#22c55e', icon: <ChevronRight size={16} /> },
                { label: 'Est. Duration', val: `${exercises.reduce((a, e) => a + e.sets * 3, 0)} min`, color: '#eab308', icon: <Clock size={16} /> },
              ].map(({ label, val, color, icon }) => (
                <div key={label} className="glass" style={{ padding: 16, textAlign: 'center', borderTop: `3px solid ${color}` }}>
                  <div style={{ color, marginBottom: 8, display: 'flex', justifyContent: 'center' }}>{icon}</div>
                  <div style={{ fontSize: 22, fontWeight: 900, color, fontFamily: "'Space Grotesk',sans-serif" }}>{val}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>{label}</div>
                </div>
              ))}
            </div>

            {/* Grouped by category */}
            {Object.entries(grouped).map(([category, exs]) => (
              <div key={category}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                  <div style={{ width: 12, height: 12, borderRadius: '50%', background: CATEGORY_COLORS[category] || '#6366f1' }} />
                  <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', textTransform: 'capitalize' }}>{category}</h2>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>({exs.length} exercise{exs.length !== 1 ? 's' : ''})</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(380px, 1fr))', gap: 16 }}>
                  {exs.map(ex => <ExerciseCard key={ex.id} ex={ex} isDoctor={isDoctor} onEdit={handleEdit} />)}
                </div>
              </div>
            ))}
          </div>
        )}

        {showModal && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div className="glass" style={{ padding: 24, width: 450, borderRadius: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20 }}>
                <h3 style={{ fontSize: 18, fontWeight: 700 }}>{editingEx ? 'Edit Exercise' : 'Add Exercise'}</h3>
                <X size={20} cursor="pointer" onClick={() => setShowModal(false)} />
              </div>
              <form onSubmit={(e: any) => {
                e.preventDefault();
                const form = e.target;
                const data = {
                  name: form.name.value,
                  category: form.category.value,
                  sets: Number(form.sets.value),
                  reps: form.reps.value,
                  difficulty: form.difficulty.value,
                  targetJoint: form.target.value,
                  description: form.desc.value,
                };
                if (editingEx) {
                  store.editExercise(editingEx.id, data);
                } else {
                  store.addExercise({ ...data, precautions: [], progressionTip: 'Increase volume over time.' } as any);
                }
                setShowModal(false);
              }} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <input name="name" defaultValue={editingEx?.name} placeholder="Exercise Name" required style={{ padding: 10, background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', borderRadius: 8, color: 'white', outline: 'none' }} />
                
                <div style={{ display: 'flex', gap: 12 }}>
                  <select name="category" defaultValue={editingEx?.category || 'strength'} style={{ flex: 1, padding: 10, background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', borderRadius: 8, color: 'white', outline: 'none' }}>
                    {Object.keys(CATEGORY_COLORS).map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <select name="difficulty" defaultValue={editingEx?.difficulty || 'beginner'} style={{ flex: 1, padding: 10, background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', borderRadius: 8, color: 'white', outline: 'none' }}>
                    <option value="beginner">Beginner</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                  </select>
                </div>

                <div style={{ display: 'flex', gap: 12 }}>
                  <input name="sets" type="number" defaultValue={editingEx?.sets || 3} placeholder="Sets" required style={{ flex: 1, padding: 10, background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', borderRadius: 8, color: 'white', outline: 'none' }} />
                  <input name="reps" defaultValue={editingEx?.reps || '10'} placeholder="Reps" required style={{ flex: 1, padding: 10, background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', borderRadius: 8, color: 'white', outline: 'none' }} />
                  <input name="target" defaultValue={editingEx?.targetJoint || 'knee'} placeholder="Target Joint" required style={{ flex: 1, padding: 10, background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', borderRadius: 8, color: 'white', outline: 'none' }} />
                </div>

                <textarea name="desc" defaultValue={editingEx?.description} placeholder="Description..." required rows={3} style={{ padding: 10, background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', borderRadius: 8, color: 'white', outline: 'none', resize: 'vertical' }} />
                
                <button type="submit" className="btn-primary" style={{ marginTop: 12 }}>{editingEx ? 'Save Changes' : 'Add Exercise'}</button>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
