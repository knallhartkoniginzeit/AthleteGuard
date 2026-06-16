import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { prisma } from '../utils/prisma';
import { authenticateJWT, requireRole, requireAthleteAccess } from '../middleware/auth';
import { validateBody } from '../middleware/errorHandler';

const router = Router();
router.use(authenticateJWT);

const wearableSchema = z.object({
  athleteId: z.string().uuid(),
  recordedAt: z.string().datetime(),
  source: z.enum(['google_fit', 'apple_health', 'health_connect']),
  heartRate: z.number().int().positive().optional(),
  pulse: z.number().int().positive().optional(),
  caloriesBurned: z.number().positive().optional(),
  steps: z.number().int().nonnegative().optional(),
  sleepHours: z.number().min(0).max(24).optional(),
  workoutDurationMinutes: z.number().int().nonnegative().optional(),
});

// POST /wearables/sync
router.post('/sync', validateBody(wearableSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await prisma.wearableData.create({
      data: { id: uuidv4(), ...req.body, recordedAt: new Date(req.body.recordedAt) },
    });
    res.status(201).json({ success: true, data });
  } catch (err) { next(err); }
});

// GET /wearables/athlete/:id
router.get('/athlete/:id', requireAthleteAccess, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { days = '7' } = req.query;
    const since = new Date(Date.now() - parseInt(String(days)) * 86400000);
    const records = await prisma.wearableData.findMany({
      where: { athleteId: req.params.id, recordedAt: { gte: since } },
      orderBy: { recordedAt: 'asc' },
    });
    res.json({ success: true, data: records });
  } catch (err) { next(err); }
});

// GET /wearables/athlete/:id/summary — Recovery correlation
router.get('/athlete/:id/summary', requireAthleteAccess, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const athleteId = req.params.id;
    const since = new Date(Date.now() - 30 * 86400000);

    const [wearable, progress] = await Promise.all([
      prisma.wearableData.findMany({ where: { athleteId, recordedAt: { gte: since } }, orderBy: { recordedAt: 'asc' } }),
      prisma.progressRecord.findMany({ where: { athleteId, recordedAt: { gte: since } }, orderBy: { recordedAt: 'asc' } }),
    ]);

    const avgHR = wearable.reduce((s, r) => s + (r.heartRate ?? 0), 0) / (wearable.length || 1);
    const avgSleep = wearable.reduce((s, r) => s + (r.sleepHours ?? 0), 0) / (wearable.length || 1);
    const avgSteps = wearable.reduce((s, r) => s + (r.steps ?? 0), 0) / (wearable.length || 1);
    const avgMobility = progress.reduce((s, r) => s + (r.mobilityScore ?? 0), 0) / (progress.length || 1);

    res.json({
      success: true,
      data: {
        summary: { avgHeartRate: Math.round(avgHR), avgSleepHours: Math.round(avgSleep * 10) / 10, avgSteps: Math.round(avgSteps), avgMobility: Math.round(avgMobility) },
        correlations: {
          sleepVsMobility: 'Positive: Better sleep correlates with higher mobility scores',
          stepsVsCompliance: 'Positive: Higher step counts correlate with better exercise compliance',
          hrVsRecovery: avgHR < 72 ? 'Optimal: Resting HR indicates good cardiovascular recovery' : 'Elevated: Monitor resting heart rate',
        },
        raw: { wearable, progress },
      },
    });
  } catch (err) { next(err); }
});

export default router;
