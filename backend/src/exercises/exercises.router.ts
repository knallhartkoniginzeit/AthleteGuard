import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { prisma } from '../utils/prisma';
import { authenticateJWT, requireRole, requireAthleteAccess } from '../middleware/auth';
import { AppError, validateBody } from '../middleware/errorHandler';

const router = Router();
router.use(authenticateJWT);

const createExerciseSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().optional(),
  videoUrl: z.string().url().optional(),
  targetMuscle: z.string().optional(),
  injuryType: z.string().optional(),
  difficulty: z.enum(['easy', 'medium', 'hard']).default('medium'),
  durationMinutes: z.number().int().positive().optional(),
  repetitions: z.number().int().positive().optional(),
  sets: z.number().int().positive().optional(),
  phase: z.string().optional(),
});

const assignExerciseSchema = z.object({
  athleteId: z.string().uuid(),
  exerciseId: z.string().uuid(),
  scheduledDate: z.string().datetime(),
});

const logExerciseSchema = z.object({
  exerciseId: z.string().uuid(),
  scheduledDate: z.string().datetime().optional(),
  status: z.enum(['completed', 'skipped']),
  painLevel: z.number().int().min(0).max(10).optional(),
  notes: z.string().optional(),
});

// GET /exercises — exercise library
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { injuryType, difficulty, search } = req.query;
    const exercises = await prisma.exerciseLibrary.findMany({
      where: {
        ...(injuryType && { injuryType: { contains: String(injuryType), mode: 'insensitive' } }),
        ...(difficulty && { difficulty: String(difficulty) as any }),
        ...(search && { name: { contains: String(search), mode: 'insensitive' } }),
      },
      include: { creator: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, data: exercises });
  } catch (err) { next(err); }
});

// POST /exercises — Doctor creates custom exercise
router.post('/', requireRole('doctor'), validateBody(createExerciseSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const exercise = await prisma.exerciseLibrary.create({
      data: { id: uuidv4(), ...req.body, createdBy: req.user!.userId },
    });
    res.status(201).json({ success: true, data: exercise });
  } catch (err) { next(err); }
});

// POST /exercises/assign
router.post('/assign', requireRole('doctor'), validateBody(assignExerciseSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { athleteId, exerciseId, scheduledDate } = req.body;
    const exercise = await prisma.exerciseLibrary.findUnique({ where: { id: exerciseId } });
    if (!exercise) throw new AppError('Exercise not found', 404);

    const log = await prisma.exerciseLog.create({
      data: { id: uuidv4(), athleteId, exerciseId, scheduledDate: new Date(scheduledDate), status: 'pending' },
      include: { exercise: true },
    });

    // Also add to calendar
    await prisma.calendarEvent.create({
      data: { id: uuidv4(), athleteId, eventType: 'exercise', title: exercise.name, description: exercise.description ?? undefined, scheduledAt: new Date(scheduledDate), durationMinutes: exercise.durationMinutes ?? 20, createdBy: req.user!.userId },
    });

    await prisma.notification.create({
      data: { id: uuidv4(), userId: athleteId, type: 'exercise', title: 'New Exercise Assigned', body: `${exercise.name} has been added to your plan for ${new Date(scheduledDate).toLocaleDateString()}.`, sentVia: { email: false, push: true, in_app: true } },
    });

    res.status(201).json({ success: true, data: log });
  } catch (err) { next(err); }
});

// GET /exercises/athlete/:id
router.get('/athlete/:id', requireAthleteAccess, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { date } = req.query;
    const logs = await prisma.exerciseLog.findMany({
      where: {
        athleteId: req.params.id,
        ...(date && { scheduledDate: { gte: new Date(String(date)), lt: new Date(new Date(String(date)).getTime() + 86400000) } }),
      },
      include: { exercise: true },
      orderBy: { scheduledDate: 'asc' },
    });
    res.json({ success: true, data: logs });
  } catch (err) { next(err); }
});

// POST /exercise-logs — Athlete logs completion
router.post('/logs', requireRole('athlete'), validateBody(logExerciseSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { exerciseId, status, painLevel, notes, scheduledDate } = req.body;
    const log = await prisma.exerciseLog.create({
      data: {
        id: uuidv4(),
        athleteId: req.user!.userId,
        exerciseId,
        status,
        painLevel,
        notes,
        scheduledDate: scheduledDate ? new Date(scheduledDate) : new Date(),
        completedAt: status === 'completed' ? new Date() : null,
      },
      include: { exercise: true },
    });
    res.status(201).json({ success: true, data: log });
  } catch (err) { next(err); }
});

// GET /exercise-logs/athlete/:id
router.get('/logs/athlete/:id', requireAthleteAccess, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { days = '30' } = req.query;
    const since = new Date(Date.now() - parseInt(String(days)) * 86400000);
    const logs = await prisma.exerciseLog.findMany({
      where: { athleteId: req.params.id, createdAt: { gte: since } },
      include: { exercise: true },
      orderBy: { scheduledDate: 'desc' },
    });

    const total = logs.length;
    const completed = logs.filter(l => l.status === 'completed').length;
    const compliance = total > 0 ? Math.round((completed / total) * 100) : 0;

    res.json({ success: true, data: logs, meta: { total, completed, skipped: total - completed, complianceRate: compliance } });
  } catch (err) { next(err); }
});

export default router;
