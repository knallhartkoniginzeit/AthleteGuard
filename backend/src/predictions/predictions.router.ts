import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { prisma } from '../utils/prisma';
import { authenticateJWT, requireRole, requireAthleteAccess } from '../middleware/auth';
import axios from 'axios';
import { config } from '../config';
import { validateBody } from '../middleware/errorHandler';

const router = Router();
router.use(authenticateJWT);

const predictionSchema = z.object({
  athleteId: z.string().uuid(),
  injuryId: z.string().uuid().optional(),
  injuryType: z.string(),
  severity: z.enum(['mild', 'moderate', 'severe']),
  daysSinceInjury: z.number().int().nonnegative(),
  age: z.number().int().positive(),
  sport: z.string(),
  mobilityPercentage: z.number().min(0).max(100),
  painLevel: z.number().int().min(0).max(10),
  strengthScore: z.number().min(0).max(100),
  complianceRate: z.number().min(0).max(1),
});

// POST /predictions/request — trigger AI prediction and save result
router.post('/request', validateBody(predictionSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { athleteId, injuryId, ...features } = req.body;

    let aiResult: any = { recovery_percentage: 50, recovery_date: null, return_to_play_date: null, confidence: 0.75 };

    try {
      const aiRes = await axios.post(`${config.aiService.url}/predict/recovery`, features, { timeout: 15000 });
      aiResult = aiRes.data;
    } catch {
      // fallback: rule-based estimate
      const sevMap = { mild: 0.8, moderate: 0.5, severe: 0.25 };
      const base = sevMap[features.severity as keyof typeof sevMap];
      const daysProgress = Math.min(features.daysSinceInjury / 180, 1);
      aiResult.recovery_percentage = Math.round(base * daysProgress * 100 * features.complianceRate + 10);
    }

    const recoveryDate = aiResult.recovery_date
      ? new Date(aiResult.recovery_date)
      : new Date(Date.now() + (aiResult.days_to_recovery ?? 90) * 86400000);

    const rtpDate = aiResult.return_to_play_date
      ? new Date(aiResult.return_to_play_date)
      : new Date(recoveryDate.getTime() + 14 * 86400000);

    const prediction = await prisma.recoveryPrediction.create({
      data: {
        id: uuidv4(),
        athleteId,
        injuryId: injuryId ?? undefined,
        recoveryPercentage: aiResult.recovery_percentage,
        predictedRecoveryDate: recoveryDate,
        returnToPlayDate: rtpDate,
        modelUsed: 'xgboost_recovery_v1',
        inputFeatures: features,
        confidenceScore: aiResult.confidence ?? 0.75,
      },
    });

    res.status(201).json({ success: true, data: prediction });
  } catch (err) { next(err); }
});

// GET /predictions/athlete/:id
router.get('/athlete/:id', requireAthleteAccess, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const predictions = await prisma.recoveryPrediction.findMany({
      where: { athleteId: req.params.id },
      include: { injury: { select: { injuryType: true, severity: true } } },
      orderBy: { predictedAt: 'desc' },
    });
    res.json({ success: true, data: predictions });
  } catch (err) { next(err); }
});

export default router;
