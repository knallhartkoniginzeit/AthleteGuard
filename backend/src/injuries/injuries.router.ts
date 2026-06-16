import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { prisma } from '../utils/prisma';
import { authenticateJWT, requireRole, requireAthleteAccess } from '../middleware/auth';
import { AppError, validateBody } from '../middleware/errorHandler';

const router = Router();
router.use(authenticateJWT);

const INJURY_TYPES = ['ACL Tear','Meniscus Tear','Hamstring Strain','Quadriceps Strain','Rotator Cuff Injury','Shoulder Impingement','Frozen Shoulder','Ankle Sprain','Achilles Tendinitis','Tennis Elbow','Golfer\'s Elbow'] as const;

const createInjurySchema = z.object({
  athleteId: z.string().uuid(),
  injuryType: z.enum(INJURY_TYPES),
  injuryDate: z.string().datetime().optional(),
  injuryLocation: z.string().optional(),
  severity: z.enum(['mild', 'moderate', 'severe']),
  notes: z.string().optional(),
});

const updateInjurySchema = createInjurySchema.partial().omit({ athleteId: true });

// POST /injuries — Doctor creates injury record
router.post('/', requireRole('doctor'), validateBody(createInjurySchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const injury = await prisma.injury.create({
      data: {
        id: uuidv4(),
        ...req.body,
        doctorId: req.user!.userId,
        injuryDate: req.body.injuryDate ? new Date(req.body.injuryDate) : undefined,
      },
      include: { athlete: { select: { name: true, email: true } }, doctor: { select: { name: true } } },
    });

    // Create a calendar event for initial assessment
    await prisma.calendarEvent.create({
      data: { id: uuidv4(), athleteId: req.body.athleteId, eventType: 'assessment', title: `Initial Assessment — ${req.body.injuryType}`, scheduledAt: new Date(Date.now() + 24 * 60 * 60 * 1000), durationMinutes: 30, createdBy: req.user!.userId },
    });

    res.status(201).json({ success: true, data: injury });
  } catch (err) { next(err); }
});

// GET /injuries/athlete/:id
router.get('/athlete/:id', requireAthleteAccess, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const injuries = await prisma.injury.findMany({
      where: { athleteId: req.params.id },
      include: { doctor: { select: { id: true, name: true, doctorProfile: { select: { specialization: true } } } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, data: injuries });
  } catch (err) { next(err); }
});

// PUT /injuries/:id
router.put('/:id', requireRole('doctor'), validateBody(updateInjurySchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const injury = await prisma.injury.update({
      where: { id: req.params.id },
      data: { ...req.body, injuryDate: req.body.injuryDate ? new Date(req.body.injuryDate) : undefined },
    });
    res.json({ success: true, data: injury });
  } catch (err) { next(err); }
});

// DELETE /injuries/:id — soft delete
router.delete('/:id', requireRole('doctor'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    await prisma.injury.update({ where: { id: req.params.id }, data: { isActive: false } });
    res.json({ success: true, message: 'Injury record deactivated' });
  } catch (err) { next(err); }
});

export default router;
