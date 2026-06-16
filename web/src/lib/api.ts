import axios from 'axios';

const AI_BASE = process.env.NEXT_PUBLIC_AI_URL || 'http://localhost:8000';
const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

const ai = axios.create({ baseURL: AI_BASE, timeout: 30000 });
const api = axios.create({ baseURL: API_BASE, timeout: 15000 });

// ─── AI Service ───────────────────────────────────────────────────────────────

export async function analyzeMobility(payload: {
  athlete_id: string;
  injury_type: string;
  video_base64?: string;
  frames_data?: any[];
}) {
  const { data } = await ai.post('/analyze/mobility', payload);
  return data;
}

export async function analyzeSeverity(payload: {
  mobility_percentage: number;
  symmetry_score: number;
  stability_score: number;
  balance_score: number;
  pain_level: number;
  rom_percentage?: number;
}) {
  const { data } = await ai.post('/analyze/severity', payload);
  return data;
}

export async function predictRecovery(payload: {
  injury_type: string;
  severity: string;
  days_since_injury: number;
  age: number;
  sport: string;
  mobility_percentage: number;
  pain_level: number;
  strength_score?: number;
  compliance_rate?: number;
}) {
  const { data } = await ai.post('/predict/recovery', payload);
  return data;
}

export async function analyzeReinjuryRisk(payload: {
  athlete_id: string;
  recent_assessments: any[];
}) {
  const { data } = await ai.post('/analyze/reinjury-risk', payload);
  return data;
}

export async function recommendExercises(payload: {
  injury_type: string;
  severity: string;
  recovery_stage: string;
  mobility_score: number;
  pain_level: number;
  age?: number;
  sport?: string;
}) {
  const { data } = await ai.post('/recommend/exercises', payload);
  return data;
}

export async function getAIHealth() {
  const { data } = await ai.get('/health');
  return data;
}

// ─── Backend API (future auth integration) ───────────────────────────────────

export async function saveMobilityAssessment(payload: any, token?: string) {
  const { data } = await api.post('/mobility', payload, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  return data;
}

export async function getMobilityHistory(athleteId: string, token?: string) {
  const { data } = await api.get(`/mobility/athlete/${athleteId}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  return data;
}
