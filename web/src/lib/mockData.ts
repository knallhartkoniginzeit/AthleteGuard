// ─── Shared Mock Data ─────────────────────────────────────────────────────────
import { MobilityAssessment } from './types';

export type InjurySide = 'left' | 'right' | 'bilateral';

export interface AthleteProfile {
  id: string;
  name: string;
  email: string;
  coachEmail?: string;
  sport: string;
  ageYears: number;
  injuryType: string;
  injurySide: InjurySide;
  severity: 'mild' | 'moderate' | 'severe';
  daysSinceInjury: number;
  painLevel: number;
  mobilityHistory: MobilityAssessment[];
  recoveryPrediction: RecoveryPrediction | null;
  reinjuryRisk: ReinjuryRisk | null;
  exerciseRecommendations: ExerciseRecommendation[];
}

export interface RecoveryPrediction {
  recovery_percentage: number;
  days_to_recovery: number;
  recovery_date: string;
  return_to_play_date: string;
  confidence: number;
  model_used: string;
}

export interface ReinjuryRisk {
  risk_score: number;
  risk_level: 'low' | 'medium' | 'high';
  risk_factors: string[];
  confidence: number;
}

export interface ExerciseRecommendation {
  id: string;
  name: string;
  category: 'flexibility' | 'strength' | 'balance' | 'cardio' | 'recovery';
  description: string;
  sets: number;
  reps: string;
  duration?: string;
  holdTime?: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  targetJoint: string;
  videoUrl?: string;
  precautions: string[];
  progressionTip: string;
}

// ─── Exercises per injury ─────────────────────────────────────────────────────

export const EXERCISE_LIBRARY: Record<string, ExerciseRecommendation[]> = {
  'ACL Tear': [
    { id: 'ex1', name: 'Heel Slides', category: 'flexibility', description: 'Lying flat, slide heel toward buttocks, bending knee as far as comfortable. Hold 2s then slide back.', sets: 3, reps: '15', difficulty: 'beginner', targetJoint: 'knee', precautions: ['Stop if sharp pain', 'Do not force range'], progressionTip: 'Increase range by 5° each week' },
    { id: 'ex2', name: 'Quad Sets', category: 'strength', description: 'Lying with leg straight, tighten quadriceps muscle by pressing knee toward floor. Hold 10 seconds.', sets: 3, reps: '20', holdTime: '10s', difficulty: 'beginner', targetJoint: 'knee', precautions: ['Keep back straight', 'Breathe normally'], progressionTip: 'Progress to mini squats when pain free' },
    { id: 'ex3', name: 'Straight Leg Raises', category: 'strength', description: 'Lying flat, tighten quad then raise leg to 45°. Slowly lower. Builds VMO without knee stress.', sets: 3, reps: '15', difficulty: 'beginner', targetJoint: 'knee', precautions: ['Lock knee fully before raising', 'No swinging'], progressionTip: 'Add 0.5kg ankle weight when 3 sets easy' },
    { id: 'ex4', name: 'Mini Wall Squats', category: 'strength', description: 'Stand with back against wall. Slide down to 45° knee bend only. Hold 10s. Build quad strength safely.', sets: 3, reps: '10', holdTime: '10s', difficulty: 'intermediate', targetJoint: 'knee', precautions: ['Never go past 90°', 'Keep knees aligned over toes'], progressionTip: 'Deepen angle 5° each week as tolerated' },
    { id: 'ex5', name: 'Terminal Knee Extension', category: 'strength', description: 'With resistance band behind knee, stand and straighten knee fully from 30° bend. Controls final ROM.', sets: 3, reps: '20', difficulty: 'intermediate', targetJoint: 'knee', precautions: ['Light band resistance only', 'Slow controlled movement'], progressionTip: 'Increase band resistance progressively' },
    { id: 'ex6', name: 'Single Leg Balance', category: 'balance', description: 'Stand on injured leg for 30s. Progress to eyes closed. Builds neuromuscular control critical for ACL protection.', sets: 3, reps: '1', duration: '30s', difficulty: 'intermediate', targetJoint: 'knee', precautions: ['Near a wall for safety', 'Do not lock knee'], progressionTip: 'Add foam pad when 30s stable' },
  ],
  'Hamstring Strain': [
    { id: 'ex7', name: 'Prone Hip Extension', category: 'strength', description: 'Lying face down, squeeze glutes and lift leg 15cm. Hold 3s. Strengthens hamstring through its full range.', sets: 3, reps: '12', difficulty: 'beginner', targetJoint: 'hip', precautions: ['Do not arch lower back excessively', 'Slow controlled lift'], progressionTip: 'Progress to resisted hip extension with band' },
    { id: 'ex8', name: 'Standing Hamstring Curl', category: 'strength', description: 'Stand holding support. Curl heel toward buttocks slowly. Eccentric phase (lowering) is most important.', sets: 3, reps: '15', difficulty: 'beginner', targetJoint: 'hamstring', precautions: ['No pain during movement', 'Hold support for balance'], progressionTip: 'Add ankle weight when 3x15 easy' },
    { id: 'ex9', name: 'Supine Hamstring Stretch', category: 'flexibility', description: 'Lying on back, hold thigh and straighten knee until stretch felt in hamstring. Hold 30s.', sets: 3, reps: '1', holdTime: '30s', difficulty: 'beginner', targetJoint: 'hamstring', precautions: ['Gentle pull only', 'No bouncing'], progressionTip: 'Aim to increase straightening 5° per week' },
    { id: 'ex10', name: 'Nordic Curl Progressions', category: 'strength', description: 'Kneeling with feet secured, slowly lower upper body forward controlling with hamstrings. Highly effective eccentric strengthener.', sets: 3, reps: '6', difficulty: 'advanced', targetJoint: 'hamstring', precautions: ['Only start when 70%+ mobility restored', 'Have partner secure feet'], progressionTip: 'Increase reps by 2 each session' },
  ],
  'Rotator Cuff Injury': [
    { id: 'ex11', name: 'Pendulum Circles', category: 'recovery', description: 'Lean forward with good hand on table. Let injured arm hang freely and swing in small circles. Relieves shoulder joint compression.', sets: 3, reps: '20', duration: '60s', difficulty: 'beginner', targetJoint: 'shoulder', precautions: ['Totally relaxed arm', 'No forcing'], progressionTip: 'Gradually increase circle size' },
    { id: 'ex12', name: 'External Rotation with Band', category: 'strength', description: 'Elbow at 90°, band around wrist, rotate forearm outward keeping elbow at side. Targets infraspinatus and teres minor.', sets: 3, reps: '15', difficulty: 'intermediate', targetJoint: 'shoulder', precautions: ['Light resistance only', 'Pain free range only'], progressionTip: 'Increase resistance one band level every 2 weeks' },
    { id: 'ex13', name: 'Wall Slide', category: 'flexibility', description: 'Stand with forearms on wall. Slide arms overhead maintaining contact. Opens shoulder and activates lower trapezius.', sets: 3, reps: '12', difficulty: 'beginner', targetJoint: 'shoulder', precautions: ['Mild stretch only', 'Stop if pain radiates down arm'], progressionTip: 'Increase slide height as range improves' },
    { id: 'ex14', name: 'Scapular Retraction', category: 'strength', description: 'Seated or standing, squeeze shoulder blades together and hold 10s. Essential for rotator cuff health.', sets: 3, reps: '15', holdTime: '10s', difficulty: 'beginner', targetJoint: 'shoulder', precautions: ['No shrugging', 'Neck relaxed'], progressionTip: 'Progress to rows with resistance band' },
  ],
  'Frozen Shoulder': [
    { id: 'ex15', name: 'Codman Pendulums', category: 'recovery', description: 'Lean over with arm hanging, use body sway to create small arm circles. Gentle distraction mobilization.', sets: 4, reps: '20', duration: '2min', difficulty: 'beginner', targetJoint: 'shoulder', precautions: ['No forced movement', 'Very gentle'], progressionTip: 'Increase circle size and time daily' },
    { id: 'ex16', name: 'Cross-Body Arm Stretch', category: 'flexibility', description: 'Pull injured arm across chest with other arm. Hold 30s. Targets posterior capsule which is often tight in frozen shoulder.', sets: 3, reps: '1', holdTime: '30s', difficulty: 'beginner', targetJoint: 'shoulder', precautions: ['Gentle pressure only', 'Should feel stretch not pain'], progressionTip: 'Work toward full cross-body position' },
    { id: 'ex17', name: 'Wall Climbing', category: 'flexibility', description: 'Walk fingers up wall as high as comfortable. Mark progress with tape. Gradually reclaim range.', sets: 3, reps: '10', difficulty: 'beginner', targetJoint: 'shoulder', precautions: ['Only pain-free range', 'Do not force'], progressionTip: 'Mark highest point and try to beat it daily' },
  ],
  'Ankle Sprain': [
    { id: 'ex18', name: 'Ankle Alphabet', category: 'flexibility', description: 'Trace letters A-Z with toes in the air. Improves full ankle ROM in all planes.', sets: 3, reps: '1', duration: '60s', difficulty: 'beginner', targetJoint: 'ankle', precautions: ['Seated, non-weight bearing initially', 'No pain'], progressionTip: 'Progress to standing when swelling resolved' },
    { id: 'ex19', name: 'Calf Raises', category: 'strength', description: 'Rise onto toes, hold 2s at top, lower slowly. Eccentric loading strengthens peroneal muscles protecting the ankle.', sets: 3, reps: '20', difficulty: 'beginner', targetJoint: 'ankle', precautions: ['Hold wall for balance', 'Equal weight through both feet initially'], progressionTip: 'Progress to single-leg calf raise' },
    { id: 'ex20', name: 'BOSU Balance', category: 'balance', description: 'Stand on BOSU dome (or folded towel). Single leg balance. Critical for proprioception restoration after ankle sprain.', sets: 3, reps: '1', duration: '30s', difficulty: 'intermediate', targetJoint: 'ankle', precautions: ['Near a wall', 'Start with both feet'], progressionTip: 'Add small perturbations when stable' },
  ],
  'Meniscus Tear': [
    { id: 'ex21', name: 'Prone Knee Flexion', category: 'flexibility', description: 'Lying face down, gently bend knee as far as comfortable. Restore knee flexion without weight bearing.', sets: 3, reps: '15', difficulty: 'beginner', targetJoint: 'knee', precautions: ['No pain in joint line', 'Support thigh on pillow'], progressionTip: 'Aim for additional 10° per week' },
    { id: 'ex22', name: 'Step-Ups', category: 'strength', description: 'Step up onto 10cm step, lead with injured leg. Controls full knee loading progressively.', sets: 3, reps: '12', difficulty: 'intermediate', targetJoint: 'knee', precautions: ['Pain-free only', 'Hold rail initially'], progressionTip: 'Increase step height every 2 weeks' },
  ],
  'Shoulder Impingement': [
    { id: 'ex23', name: 'Doorway Chest Stretch', category: 'flexibility', description: 'Stand in doorway, forearms on frame, lean forward. Opens anterior shoulder and reduces impingement.', sets: 3, reps: '1', holdTime: '30s', difficulty: 'beginner', targetJoint: 'shoulder', precautions: ['Gentle lean only', 'No shoulder shrug'], progressionTip: 'Increase lean angle as stretch tolerance improves' },
    { id: 'ex24', name: 'Prone Y-T-W', category: 'strength', description: 'Lying face down on table, raise arms into Y, T and W positions. Activates all lower and middle trapezius fibres.', sets: 3, reps: '10', difficulty: 'intermediate', targetJoint: 'shoulder', precautions: ['No neck strain', 'Start with no weights'], progressionTip: 'Add 0.5kg weight when form perfect' },
  ],
  'Wrist Sprain': [
    { id: 'ex25', name: 'Wrist Flexion Stretch', category: 'flexibility', description: 'Gently pull fingers toward underside of wrist. Hold 30s.', sets: 3, reps: '1', holdTime: '30s', difficulty: 'beginner', targetJoint: 'wrist', precautions: ['Gentle stretch only', 'No sharp pain'], progressionTip: 'Increase stretch slightly each week' },
    { id: 'ex26', name: 'Wrist Extensions', category: 'strength', description: 'Hold a light weight, palm down over edge of table. Lift hand up.', sets: 3, reps: '15', difficulty: 'intermediate', targetJoint: 'wrist', precautions: ['Use light weight', 'Slow movement'], progressionTip: 'Increase weight gradually' },
  ],
};

// ─── Generate realistic history ───────────────────────────────────────────────

function makeAssessment(mob: number, days: number): MobilityAssessment {
  return {
    joint_angles: {
      left_knee: Math.round(mob * 1.3 + (Math.random() - 0.5) * 10),
      right_knee: Math.round(mob * 1.3 + (Math.random() - 0.5) * 8),
      left_hip: Math.round(mob * 1.5 + 20),
      right_hip: Math.round(mob * 1.5 + 18),
      left_shoulder: Math.round(mob * 1.6 + 30),
      right_shoulder: Math.round(mob * 1.6 + 28),
      left_elbow: Math.round(mob * 1.4 + 20),
      right_elbow: Math.round(mob * 1.4 + 22),
      left_ankle: Math.round(mob * 0.9 + 20),
      right_ankle: Math.round(mob * 0.9 + 21),
      left_wrist: Math.round(mob * 1.5 + 30),
      right_wrist: Math.round(mob * 1.5 + 30),
    },
    symmetry_score: Math.min(98, Math.round(mob * 1.05 + Math.random() * 5)),
    stability_score: Math.min(95, Math.round(mob + 10 + Math.random() * 8)),
    gait_score: Math.min(92, Math.round(mob * 0.95 + Math.random() * 6)),
    rom: Math.round(mob * 1.35),
    flexion: Math.round(mob * 1.1),
    extension: Math.round(mob * 0.5),
    mobility_percentage: Math.round(mob),
    inference_time_ms: 12 + Math.round(Math.random() * 8),
  };
}

// Generates a realistic progressive recovery curve over N sessions
function generateHistory(baseMob: number, sessions: number): MobilityAssessment[] {
  const history: MobilityAssessment[] = [];
  for (let i = sessions; i >= 0; i--) {
    const progress = (sessions - i) / sessions;
    const target = baseMob + (90 - baseMob) * progress;
    const noise = (Math.random() - 0.5) * 8;
    history.push(makeAssessment(Math.max(30, Math.min(95, target + noise)), i));
  }
  return history;
}

function daysFromNow(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

// ─── Mock Athletes ─────────────────────────────────────────────────────────────

export const MOCK_ATHLETES: AthleteProfile[] = [
  {
    id: 'ath-001',
    name: 'Alex Johnson',
    email: 'athlete@guard.ai',
    sport: 'Football',
    ageYears: 24,
    injuryType: 'ACL Tear',
    injurySide: 'right',
    severity: 'moderate',
    daysSinceInjury: 45,
    painLevel: 3,
    mobilityHistory: [],
    recoveryPrediction: null,
    reinjuryRisk: null,
    exerciseRecommendations: EXERCISE_LIBRARY['ACL Tear'],
  },
  {
    id: 'ath-002',
    name: 'Maria Santos',
    email: 'maria@guard.ai',
    sport: 'Basketball',
    ageYears: 21,
    injuryType: 'Ankle Sprain',
    injurySide: 'left',
    severity: 'mild',
    daysSinceInjury: 12,
    painLevel: 2,
    mobilityHistory: [],
    recoveryPrediction: null,
    reinjuryRisk: null,
    exerciseRecommendations: EXERCISE_LIBRARY['Ankle Sprain'],
  },
  {
    id: 'ath-003',
    name: 'James Okafor',
    email: 'james@guard.ai',
    sport: 'Soccer',
    ageYears: 28,
    injuryType: 'Hamstring Strain',
    injurySide: 'left',
    severity: 'severe',
    daysSinceInjury: 30,
    painLevel: 5,
    mobilityHistory: [],
    recoveryPrediction: null,
    reinjuryRisk: null,
    exerciseRecommendations: EXERCISE_LIBRARY['Hamstring Strain'],
  },
  {
    id: 'ath-004',
    name: 'Sarah Chen',
    email: 'sarah@guard.ai',
    sport: 'Swimming',
    ageYears: 19,
    injuryType: 'Rotator Cuff Injury',
    injurySide: 'right',
    severity: 'moderate',
    daysSinceInjury: 60,
    painLevel: 3,
    mobilityHistory: [],
    recoveryPrediction: null,
    reinjuryRisk: null,
    exerciseRecommendations: EXERCISE_LIBRARY['Rotator Cuff Injury'],
  },
];

export const MOCK_ATHLETES_DOCTOR = MOCK_ATHLETES; // Doctor sees all
export const MOCK_ATHLETES_COACH = MOCK_ATHLETES.filter(a =>
  ['ath-001', 'ath-002', 'ath-003'].includes(a.id)
);
