// ─── Mobility Types ───────────────────────────────────────────────────────────

export type MobilityColor = 'green' | 'yellow' | 'orange' | 'red';

export interface JointScore {
  name: string;
  angle: number;
  targetAngle: number;
  percentage: number;
  color: MobilityColor;
  label: string;
}

export interface JointAngles {
  left_knee?: number;
  right_knee?: number;
  left_hip?: number;
  right_hip?: number;
  left_shoulder?: number;
  right_shoulder?: number;
  left_elbow?: number;
  right_elbow?: number;
  left_ankle?: number;
  right_ankle?: number;
  left_wrist?: number;
  right_wrist?: number;
  [key: string]: number | undefined;
}

export interface MobilityAssessment {
  id?: string;
  joint_angles: JointAngles;
  symmetry_score: number;
  stability_score: number;
  gait_score: number;
  rom: number;
  flexion: number;
  extension: number;
  mobility_percentage: number;
  inference_time_ms?: number;
  raw_landmarks?: any[] | null;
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

// ─── Injury Profiles ──────────────────────────────────────────────────────────

export interface InjuryProfile {
  name: string;
  primaryJoint: string;
  targetAngle: number;
  rangeGreen: [number, number];
  rangeYellow: [number, number];
  rangeOrange: [number, number];
  description: string;
}

export const INJURY_PROFILES: Record<string, InjuryProfile> = {
  'ACL Tear': {
    name: 'ACL Tear',
    primaryJoint: 'knee',
    targetAngle: 130,
    rangeGreen: [120, 135],
    rangeYellow: [100, 120],
    rangeOrange: [80, 100],
    description: 'Knee Flexion ROM',
  },
  'Meniscus Tear': {
    name: 'Meniscus Tear',
    primaryJoint: 'knee',
    targetAngle: 125,
    rangeGreen: [115, 135],
    rangeYellow: [95, 115],
    rangeOrange: [75, 95],
    description: 'Knee Flexion ROM',
  },
  'Hamstring Strain': {
    name: 'Hamstring Strain',
    primaryJoint: 'hip',
    targetAngle: 160,
    rangeGreen: [150, 180],
    rangeYellow: [130, 150],
    rangeOrange: [100, 130],
    description: 'Hip Flexion ROM',
  },
  'Rotator Cuff Injury': {
    name: 'Rotator Cuff Injury',
    primaryJoint: 'shoulder',
    targetAngle: 170,
    rangeGreen: [160, 180],
    rangeYellow: [140, 160],
    rangeOrange: [100, 140],
    description: 'Shoulder Arm Raise',
  },
  'Shoulder Impingement': {
    name: 'Shoulder Impingement',
    primaryJoint: 'shoulder',
    targetAngle: 165,
    rangeGreen: [155, 180],
    rangeYellow: [135, 155],
    rangeOrange: [100, 135],
    description: 'Shoulder Flexion ROM',
  },
  'Ankle Sprain': {
    name: 'Ankle Sprain',
    primaryJoint: 'ankle',
    targetAngle: 115,
    rangeGreen: [105, 125],
    rangeYellow: [85, 105],
    rangeOrange: [65, 85],
    description: 'Ankle Dorsiflexion',
  },
  'Frozen Shoulder': {
    name: 'Frozen Shoulder',
    primaryJoint: 'shoulder',
    targetAngle: 150,
    rangeGreen: [140, 180],
    rangeYellow: [110, 140],
    rangeOrange: [80, 110],
    description: 'Shoulder Abduction ROM',
  },
  'Wrist Sprain': {
    name: 'Wrist Sprain',
    primaryJoint: 'wrist',
    targetAngle: 180,
    rangeGreen: [160, 180],
    rangeYellow: [130, 160],
    rangeOrange: [100, 130],
    description: 'Wrist Extension/Flexion ROM',
  },
};

// ─── Color Logic ──────────────────────────────────────────────────────────────

export function getMobilityColor(percentage: number): MobilityColor {
  if (percentage >= 85) return 'green';
  if (percentage >= 70) return 'yellow';
  if (percentage >= 50) return 'orange';
  return 'red';
}

export function getMobilityLabel(percentage: number): string {
  if (percentage >= 85) return 'Normal';
  if (percentage >= 70) return 'Mild Restriction';
  if (percentage >= 50) return 'Moderate Mobility Loss';
  return 'Severe Restriction';
}

export function getColorHex(color: MobilityColor): string {
  const map = {
    green: '#22c55e',
    yellow: '#eab308',
    orange: '#f97316',
    red: '#ef4444',
  };
  return map[color];
}

export function getColorGlow(color: MobilityColor): string {
  const map = {
    green: 'rgba(34,197,94,0.35)',
    yellow: 'rgba(234,179,8,0.35)',
    orange: 'rgba(249,115,22,0.35)',
    red: 'rgba(239,68,68,0.35)',
  };
  return map[color];
}

export function getAngleColor(angle: number, profile: InjuryProfile): MobilityColor {
  if (angle >= profile.rangeGreen[0]) return 'green';
  if (angle >= profile.rangeYellow[0]) return 'yellow';
  if (angle >= profile.rangeOrange[0]) return 'orange';
  return 'red';
}

export function calcMobilityPercent(current: number, target: number): number {
  return Math.min(100, Math.round((current / target) * 100));
}

// ─── Readiness Classification ─────────────────────────────────────────────────

export function getReadinessLevel(score: number): {
  label: string;
  color: MobilityColor;
  emoji: string;
} {
  if (score >= 90) return { label: 'Competition Ready', color: 'green', emoji: '🏆' };
  if (score >= 75) return { label: 'Training Ready', color: 'yellow', emoji: '💪' };
  if (score >= 50) return { label: 'Limited Activity', color: 'orange', emoji: '⚠️' };
  return { label: 'Not Ready', color: 'red', emoji: '🛑' };
}
