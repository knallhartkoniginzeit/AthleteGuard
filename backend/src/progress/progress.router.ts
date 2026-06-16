import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { prisma } from '../utils/prisma';
import { authenticateJWT, requireRole, requireAthleteAccess } from '../middleware/auth';
import { AppError, validateBody } from '../middleware/errorHandler';

const router = Router();
router.use(authenticateJWT);

const progressSchema = z.object({
  painLevel: z.number().int().min(0).max(10).optional(),
  mobilityScore: z.number().min(0).max(100).optional(),
  strengthScore: z.number().min(0).max(100).optional(),
  balanceScore: z.number().min(0).max(100).optional(),
  rangeOfMotion: z.number().min(0).max(360).optional(),
  notes: z.string().optional(),
});

// POST /progress
router.post('/', requireRole('athlete'), validateBody(progressSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const record = await prisma.progressRecord.create({
      data: { id: uuidv4(), athleteId: req.user!.userId, ...req.body },
    });
    res.status(201).json({ success: true, data: record });
  } catch (err) { next(err); }
});

// GET /progress/athlete/:id
router.get('/athlete/:id', requireAthleteAccess, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { days = '90' } = req.query;
    const since = new Date(Date.now() - parseInt(String(days)) * 86400000);
    const records = await prisma.progressRecord.findMany({
      where: { athleteId: req.params.id, recordedAt: { gte: since } },
      orderBy: { recordedAt: 'asc' },
    });
    res.json({ success: true, data: records });
  } catch (err) { next(err); }
});

// GET /progress/athlete/:id/latest
router.get('/athlete/:id/latest', requireAthleteAccess, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const record = await prisma.progressRecord.findFirst({
      where: { athleteId: req.params.id },
      orderBy: { recordedAt: 'desc' },
    });
    res.json({ success: true, data: record });
  } catch (err) { next(err); }
});

export default router;
