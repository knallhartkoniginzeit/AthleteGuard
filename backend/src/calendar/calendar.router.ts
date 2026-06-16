import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { prisma } from '../utils/prisma';
import { authenticateJWT, requireAthleteAccess } from '../middleware/auth';
import { validateBody } from '../middleware/errorHandler';

const router = Router();
router.use(authenticateJWT);

const eventSchema = z.object({
  athleteId: z.string().uuid(),
  eventType: z.enum(['exercise', 'medication', 'appointment', 'assessment']),
  title: z.string().min(1).max(200),
  description: z.string().optional(),
  scheduledAt: z.string().datetime(),
  durationMinutes: z.number().int().positive().optional(),
  isCompleted: z.boolean().optional(),
});

const updateEventSchema = eventSchema.partial().omit({ athleteId: true });

// GET /calendar/athlete/:id
router.get('/athlete/:id', requireAthleteAccess, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { start, end } = req.query;
    const events = await prisma.calendarEvent.findMany({
      where: {
        athleteId: req.params.id,
        ...(start && { scheduledAt: { gte: new Date(String(start)) } }),
        ...(end && { scheduledAt: { lte: new Date(String(end)) } }),
      },
      include: { creator: { select: { name: true, role: true } } },
      orderBy: { scheduledAt: 'asc' },
    });
    res.json({ success: true, data: events });
  } catch (err) { next(err); }
});

// POST /calendar
router.post('/', validateBody(eventSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const event = await prisma.calendarEvent.create({
      data: { id: uuidv4(), ...req.body, scheduledAt: new Date(req.body.scheduledAt), createdBy: req.user!.userId },
    });
    res.status(201).json({ success: true, data: event });
  } catch (err) { next(err); }
});

// PUT /calendar/:id
router.put('/:id', validateBody(updateEventSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const event = await prisma.calendarEvent.update({
      where: { id: req.params.id },
      data: { ...req.body, ...(req.body.scheduledAt && { scheduledAt: new Date(req.body.scheduledAt) }) },
    });
    res.json({ success: true, data: event });
  } catch (err) { next(err); }
});

// DELETE /calendar/:id
router.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    await prisma.calendarEvent.delete({ where: { id: req.params.id } });
    res.json({ success: true, message: 'Event deleted' });
  } catch (err) { next(err); }
});

export default router;
