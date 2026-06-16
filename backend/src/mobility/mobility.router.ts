import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { prisma } from '../utils/prisma';
import { authenticateJWT, requireAthleteAccess } from '../middleware/auth';
import { validateBody } from '../middleware/errorHandler';

const router = Router();
router.use(authenticateJWT);

const mobilitySchema = z.object({
  athleteId: z.string().uuid(),
  videoUrl: z.string().url().optional(),
  jointAngles: z.record(z.number()).optional(),
  symmetryScore: z.number().min(0).max(100).optional(),
  stabilityScore: z.number().min(0).max(100).optional(),
  gaitScore: z.number().min(0).max(100).optional(),
  rangeOfMotion: z.number().optional(),
  flexion: z.number().optional(),
  extension: z.number().optional(),
  mobilityPercentage: z.number().min(0).max(100).optional(),
  severityScore: z.number().optional(),
  severityLabel: z.enum(['mild', 'moderate', 'severe']).optional(),
  reinjuryRisk: z.enum(['low', 'medium', 'high']).optional(),
  rawPoseData: z.record(z.any()).optional(),
});

// POST /mobility
router.post('/', validateBody(mobilitySchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { athleteId, ...data } = req.body;
    const assessment = await prisma.mobilityAssessment.create({
      data: { id: uuidv4(), athleteId, ...data },
    });

    // Trigger reinjury risk alert if high
    if (data.reinjuryRisk === 'high') {
      await prisma.notification.create({
        data: { id: uuidv4(), userId: athleteId, type: 'assessment', title: '⚠️ High Re-Injury Risk Detected', body: 'Your latest mobility assessment indicates elevated re-injury risk. Please consult your doctor.', sentVia: { email: true, push: true, in_app: true } },
      });
    }

    res.status(201).json({ success: true, data: assessment });
  } catch (err) { next(err); }
});

// GET /mobility/athlete/:id
router.get('/athlete/:id', requireAthleteAccess, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const assessments = await prisma.mobilityAssessment.findMany({
      where: { athleteId: req.params.id },
      orderBy: { assessedAt: 'desc' },
    });
    res.json({ success: true, data: assessments });
  } catch (err) { next(err); }
});

export default router;
