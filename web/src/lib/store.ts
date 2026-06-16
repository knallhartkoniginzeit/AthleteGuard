'use client';
import { create } from 'zustand';
import {
  MobilityAssessment, JointScore, InjuryProfile, INJURY_PROFILES,
  getMobilityColor, getMobilityLabel, calcMobilityPercent,
} from './types';
import {
  AthleteProfile, InjurySide, ExerciseRecommendation, RecoveryPrediction, ReinjuryRisk, EXERCISE_LIBRARY, MOCK_ATHLETES
} from './mockData';

interface MobilityState {
  // Auth
  isAuthenticated: boolean;
  userRole: 'athlete' | 'doctor' | 'coach' | null;
  userEmail: string | null;

  // Session config (active athlete)
  injuryType: string;
  injurySide: InjurySide;
  athleteId: string;
  athleteName: string;
  sport: string;
  ageYears: number;
  daysSinceInjury: number;
  painLevel: number;
  severity: 'mild' | 'moderate' | 'severe';

  // Athlete roster (doctor/coach)
  assignedAthletes: AthleteProfile[];
  activeAthleteId: string | null;

  // Live data
  isRecording: boolean;
  currentAssessment: MobilityAssessment | null;
  jointScores: JointScore[];
  overallMobility: number;
  mobilityHistory: MobilityAssessment[];

  // Predictions / exercises
  recoveryPrediction: RecoveryPrediction | null;
  reinjuryRisk: ReinjuryRisk | null;
  exerciseRecommendations: ExerciseRecommendation[];

  // Readiness
  readinessScores: {
    mobility: number;
    balance: number;
    symmetry: number;
    strength: number;
    overall: number;
  };

  // UI
  activeTab: string;
  aiOnline: boolean;
  lastUpdated: string | null;
  theme: 'dark' | 'light';

  // ── Actions ───────────────────────────────────────────
  login: (email: string, role: 'athlete' | 'doctor' | 'coach') => void;
  logout: () => void;

  setInjuryType: (t: string) => void;
  setInjurySide: (s: InjurySide) => void;
  setAthleteId: (id: string) => void;
  setAthleteName: (n: string) => void;
  setSport: (s: string) => void;
  setAge: (a: number) => void;
  setDaysSinceInjury: (d: number) => void;
  setPainLevel: (p: number) => void;
  setSeverity: (s: 'mild' | 'moderate' | 'severe') => void;
  setIsRecording: (v: boolean) => void;

  setAssessment: (a: MobilityAssessment) => void;
  addToHistory: (a: MobilityAssessment) => void;

  setRecoveryPrediction: (p: RecoveryPrediction | null) => void;
  setReinjuryRisk: (r: ReinjuryRisk | null) => void;
  setExerciseRecommendations: (e: ExerciseRecommendation[]) => void;

  setAiOnline: (v: boolean) => void;
  setActiveTab: (t: string) => void;
  setTheme: (t: 'dark' | 'light') => void;

  switchToAthlete: (athleteId: string) => void;
  addAthlete: (profile: Omit<AthleteProfile, 'id' | 'mobilityHistory' | 'recoveryPrediction' | 'reinjuryRisk' | 'exerciseRecommendations'>) => void;
  assignCoach: (athleteId: string, coachEmail: string) => void;
  addExercise: (ex: Omit<ExerciseRecommendation, 'id'>) => void;
  editExercise: (id: string, ex: Partial<ExerciseRecommendation>) => void;
  generatePredictions: () => void;
}

// ── Helpers ────────────────────────────────────────────────────────────────────

function buildJointScores(assessment: MobilityAssessment, profile: InjuryProfile): JointScore[] {
  const angles = assessment.joint_angles;
  const wristTarget = profile.primaryJoint === 'wrist' ? profile.targetAngle : 180;
  const joints = [
    { key: 'left_shoulder',  display: 'L. Shoulder', target: 165 },
    { key: 'right_shoulder', display: 'R. Shoulder', target: 165 },
    { key: 'left_elbow',     display: 'L. Elbow',    target: 150 },
    { key: 'right_elbow',    display: 'R. Elbow',    target: 150 },
    { key: 'left_wrist',     display: 'L. Wrist',    target: wristTarget },
    { key: 'right_wrist',    display: 'R. Wrist',    target: wristTarget },
    { key: 'left_hip',       display: 'L. Hip',      target: 160 },
    { key: 'right_hip',      display: 'R. Hip',      target: 160 },
    { key: 'left_knee',      display: 'L. Knee',     target: profile.primaryJoint === 'knee' ? profile.targetAngle : 130 },
    { key: 'right_knee',     display: 'R. Knee',     target: profile.primaryJoint === 'knee' ? profile.targetAngle : 130 },
    { key: 'left_ankle',     display: 'L. Ankle',    target: 115 },
    { key: 'right_ankle',    display: 'R. Ankle',    target: 115 },
  ];
  return joints
    .filter(j => angles[j.key] !== undefined && (angles[j.key] as number) > 0)
    .map(j => {
      const angle = angles[j.key] as number;
      const pct = calcMobilityPercent(angle, j.target);
      const color = getMobilityColor(pct);
      return {
        name: j.display,
        angle: Math.round(angle),
        targetAngle: j.target,
        percentage: pct,
        color,
        label: getMobilityLabel(pct),
      };
    });
}

function buildReadiness(a: MobilityAssessment) {
  return {
    mobility: Math.round(a.mobility_percentage),
    balance: Math.round(a.stability_score),
    symmetry: Math.round(a.symmetry_score),
    strength: parseFloat((Math.min(100, a.mobility_percentage * 0.9 + 10)).toFixed(2)),
    overall: Math.round((a.mobility_percentage + a.stability_score + a.symmetry_score) / 3),
  };
}

function loadAthleteIntoState(p: AthleteProfile) {
  const profile = INJURY_PROFILES[p.injuryType] || INJURY_PROFILES['ACL Tear'];
  const latestAssessment = p.mobilityHistory[0] ?? null;
  return {
    athleteId: p.id,
    athleteName: p.name,
    sport: p.sport,
    ageYears: p.ageYears,
    injuryType: p.injuryType,
    injurySide: p.injurySide,
    severity: p.severity,
    daysSinceInjury: p.daysSinceInjury,
    painLevel: p.painLevel,
    mobilityHistory: p.mobilityHistory,
    recoveryPrediction: p.recoveryPrediction,
    reinjuryRisk: p.reinjuryRisk,
    exerciseRecommendations: p.exerciseRecommendations,
    currentAssessment: latestAssessment,
    jointScores: latestAssessment ? buildJointScores(latestAssessment, profile) : [],
    overallMobility: latestAssessment?.mobility_percentage ?? 0,
    readinessScores: latestAssessment ? buildReadiness(latestAssessment) : { mobility: 0, balance: 0, symmetry: 0, strength: 0, overall: 0 },
    lastUpdated: latestAssessment ? new Date().toISOString() : null,
  };
}

// ── Default athlete (Alex) ─────────────────────────────────────────────────────
const defaultAthlete = MOCK_ATHLETES[0];
const defaultAthleteState = loadAthleteIntoState(defaultAthlete);

// ── Store ──────────────────────────────────────────────────────────────────────
export const useMobilityStore = create<MobilityState>((set, get) => ({
  isAuthenticated: false,
  userRole: null,
  userEmail: null,

  ...defaultAthleteState,
  injurySide: defaultAthlete.injurySide,

  assignedAthletes: [],
  activeAthleteId: defaultAthlete.id,

  isRecording: false,

  activeTab: 'dashboard',
  aiOnline: false,
  theme: 'dark',

  login: (email, role) => {
    // For demo purposes, we will mutate MOCK_ATHLETES_DOCTOR (or just use MOCK_ATHLETES)
    // Actually, let's keep a local mock memory so it's fresh.
    const athletes =
      role === 'doctor' ? require('./mockData').MOCK_ATHLETES :
      role === 'coach'  ? require('./mockData').MOCK_ATHLETES.filter((a: any) => a.coachEmail === email) :
      require('./mockData').MOCK_ATHLETES.filter((a: any) => a.email === email);

    const firstAthlete = athletes[0] ?? defaultAthlete;
    const athleteState = loadAthleteIntoState(firstAthlete);

    set({
      isAuthenticated: true,
      userEmail: email,
      userRole: role,
      assignedAthletes: athletes,
      activeAthleteId: firstAthlete.id,
      ...athleteState,
    });
  },

  logout: () => set({
    isAuthenticated: false,
    userEmail: null,
    userRole: null,
    assignedAthletes: [],
    activeAthleteId: null,
  }),

  switchToAthlete: (athleteId: string) => {
    const athletes = get().assignedAthletes;
    const athlete = athletes.find(a => a.id === athleteId);
    if (!athlete) return;
    const athleteState = loadAthleteIntoState(athlete);
    set({ activeAthleteId: athleteId, ...athleteState });
  },

  setInjuryType: (t) => set({ injuryType: t }),
  setInjurySide: (s) => set({ injurySide: s }),
  setAthleteId: (id) => set({ athleteId: id }),
  setAthleteName: (n) => set({ athleteName: n }),
  setSport: (s) => set({ sport: s }),
  setAge: (a) => set({ ageYears: a }),
  setDaysSinceInjury: (d) => set({ daysSinceInjury: d }),
  setPainLevel: (p) => set({ painLevel: p }),
  setSeverity: (s) => set({ severity: s }),
  setIsRecording: (v) => set({ isRecording: v }),

  setAssessment: (a) => {
    const profile = INJURY_PROFILES[get().injuryType] || INJURY_PROFILES['ACL Tear'];
    const scores = buildJointScores(a, profile);
    const readiness = buildReadiness(a);
    set(s => {
      const dbAthletes = require('./mockData').MOCK_ATHLETES as any[];
      const idx = dbAthletes.findIndex(ath => ath.id === s.activeAthleteId);
      if (idx !== -1 && dbAthletes[idx].mobilityHistory[0] !== a) {
          // just to be safe, though addToHistory handles the array
      }
      return {
        currentAssessment: a,
        jointScores: scores,
        overallMobility: a.mobility_percentage,
        readinessScores: readiness,
        lastUpdated: new Date().toISOString(),
      };
    });
  },

  addToHistory: (a) => set(s => {
    const newHistory = [a, ...s.mobilityHistory].slice(0, 50);
    const newAthletes = s.assignedAthletes.map(ath => 
      ath.id === s.activeAthleteId ? { ...ath, mobilityHistory: newHistory } : ath
    );
    const dbAthletes = require('./mockData').MOCK_ATHLETES as any[];
    const idx = dbAthletes.findIndex(ath => ath.id === s.activeAthleteId);
    if (idx !== -1) dbAthletes[idx].mobilityHistory = newHistory;

    return { mobilityHistory: newHistory, assignedAthletes: newAthletes };
  }),

  setRecoveryPrediction: (p) => set(s => {
    const newAthletes = s.assignedAthletes.map(ath => 
      ath.id === s.activeAthleteId ? { ...ath, recoveryPrediction: p } : ath
    );
    const dbAthletes = require('./mockData').MOCK_ATHLETES as any[];
    const idx = dbAthletes.findIndex(ath => ath.id === s.activeAthleteId);
    if (idx !== -1) dbAthletes[idx].recoveryPrediction = p;
    return { recoveryPrediction: p, assignedAthletes: newAthletes };
  }),

  setReinjuryRisk: (r) => set(s => {
    const newAthletes = s.assignedAthletes.map(ath => 
      ath.id === s.activeAthleteId ? { ...ath, reinjuryRisk: r } : ath
    );
    const dbAthletes = require('./mockData').MOCK_ATHLETES as any[];
    const idx = dbAthletes.findIndex(ath => ath.id === s.activeAthleteId);
    if (idx !== -1) dbAthletes[idx].reinjuryRisk = r;
    return { reinjuryRisk: r, assignedAthletes: newAthletes };
  }),

  setExerciseRecommendations: (e) => set(s => {
    const newAthletes = s.assignedAthletes.map(ath => 
      ath.id === s.activeAthleteId ? { ...ath, exerciseRecommendations: e } : ath
    );
    const dbAthletes = require('./mockData').MOCK_ATHLETES as any[];
    const idx = dbAthletes.findIndex(ath => ath.id === s.activeAthleteId);
    if (idx !== -1) dbAthletes[idx].exerciseRecommendations = e;
    return { exerciseRecommendations: e, assignedAthletes: newAthletes };
  }),

  generatePredictions: () => {
    const s = get();
    if (!s.currentAssessment) return;
    
    const mob = s.currentAssessment.mobility_percentage;
    const isGood = mob > 80;
    
    const d = new Date();
    d.setDate(d.getDate() + (isGood ? 10 : 30));
    
    s.setRecoveryPrediction({
      recovery_percentage: mob,
      days_to_recovery: isGood ? 10 : 30,
      recovery_date: d.toLocaleDateString(),
      return_to_play_date: new Date(d.getTime() + 14*86400000).toLocaleDateString(),
      confidence: 85 + Math.round(Math.random() * 10),
      model_used: 'AthleteGuard-v2',
    });
    
    s.setReinjuryRisk({
      risk_score: isGood ? 25 : 65,
      risk_level: isGood ? 'low' : 'high',
      risk_factors: isGood ? ['Minor strength asymmetry'] : ['Poor ROM', 'High pain reported', 'Compensatory gait'],
      confidence: 88,
    });
    
    // Refresh exercises if none or if we want to reset them based on mobility
    if (!Array.isArray(s.exerciseRecommendations) || s.exerciseRecommendations.length === 0) {
      s.setExerciseRecommendations(EXERCISE_LIBRARY[s.injuryType] || []);
    }
  },

  setAiOnline: (v) => set({ aiOnline: v }),
  setActiveTab: (t) => set({ activeTab: t }),

  setTheme: (t) => {
    set({ theme: t });
    if (typeof document !== 'undefined') {
      if (t === 'light') {
        document.documentElement.classList.add('light-mode');
      } else {
        document.documentElement.classList.remove('light-mode');
      }
    }
  },

  addAthlete: (profile) => {
    const newAthlete: AthleteProfile = {
      ...profile,
      id: `ath-${Math.random().toString(36).substring(2, 9)}`,
      mobilityHistory: [],
      recoveryPrediction: null,
      reinjuryRisk: null,
      exerciseRecommendations: EXERCISE_LIBRARY[profile.injuryType] || [],
    };
    require('./mockData').MOCK_ATHLETES.push(newAthlete);
    set(s => ({ assignedAthletes: [...s.assignedAthletes, newAthlete] }));
  },

  assignCoach: (athleteId, coachEmail) => {
    const dbAthletes = require('./mockData').MOCK_ATHLETES as any[];
    const idx = dbAthletes.findIndex(a => a.id === athleteId);
    if (idx !== -1) {
      dbAthletes[idx].coachEmail = coachEmail;
    }
    set(s => ({
      assignedAthletes: s.assignedAthletes.map(a => a.id === athleteId ? { ...a, coachEmail } as any : a)
    }));
  },

  addExercise: (ex) => {
    const newEx = { ...ex, id: `ex-${Math.random().toString(36).substring(2, 9)}` };
    set(s => {
      const newRecs = [...s.exerciseRecommendations, newEx];
      // Sync to the active athlete in the roster
      const newAthletes = s.assignedAthletes.map(a => 
        a.id === s.activeAthleteId ? { ...a, exerciseRecommendations: newRecs } : a
      );
      const dbAthletes = require('./mockData').MOCK_ATHLETES as any[];
      const idx = dbAthletes.findIndex(a => a.id === s.activeAthleteId);
      if (idx !== -1) dbAthletes[idx].exerciseRecommendations = newRecs;

      return { exerciseRecommendations: newRecs, assignedAthletes: newAthletes };
    });
  },

  editExercise: (id, updates) => {
    set(s => {
      const newRecs = s.exerciseRecommendations.map(e => e.id === id ? { ...e, ...updates } : e);
      // Sync to roster
      const newAthletes = s.assignedAthletes.map(a => 
        a.id === s.activeAthleteId ? { ...a, exerciseRecommendations: newRecs } : a
      );
      const dbAthletes = require('./mockData').MOCK_ATHLETES as any[];
      const idx = dbAthletes.findIndex(a => a.id === s.activeAthleteId);
      if (idx !== -1) dbAthletes[idx].exerciseRecommendations = newRecs;

      return { exerciseRecommendations: newRecs, assignedAthletes: newAthletes };
    });
  },
}));
