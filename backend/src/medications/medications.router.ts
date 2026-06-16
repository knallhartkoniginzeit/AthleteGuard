import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { prisma } from '../utils/prisma';
import { authenticateJWT, requireRole, requireAthleteAccess } from '../middleware/auth';
import { AppError, validateBody } from '../middleware/errorHandler';

const router = Router();
router.use(authenticateJWT);

const medicationSchema = z.object({
  athleteId: z.string().uuid(),
  medicationName: z.string().min(1),
  dosage: z.string().optional(),
  frequency: z.string().optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  reminderEmail: z.boolean().default(true),
  reminderPush: z.boolean().default(true),
});

const adherenceSchema = z.object({
  date: z.string().datetime(),
  taken: z.boolean(),
  notes: z.string().optional(),
});

// POST /medications
router.post('/', requireRole('doctor'), validateBody(medicationSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { athleteId, ...rest } = req.body;
    const med = await prisma.medicationRecord.create({
      data: {
        id: uuidv4(),
        athleteId,
        doctorId: req.user!.userId,
        ...rest,
        startDate: rest.startDate ? new Date(rest.startDate) : undefined,
        endDate: rest.endDate ? new Date(rest.endDate) : undefined,
        adherenceLog: {},
      },
    });

    await prisma.notification.create({
      data: { id: uuidv4(), userId: athleteId, type: 'medication', title: 'New Medication Prescribed', body: `Dr. ${req.user!.email} has prescribed ${rest.medicationName} (${rest.dosage ?? ''}).`, sentVia: { email: true, push: true, in_app: true } },
    });

    res.status(201).json({ success: true, data: med });
  } catch (err) { next(err); }
});

// GET /medications/athlete/:id
router.get('/athlete/:id', requireAthleteAccess, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const meds = await prisma.medicationRecord.findMany({
      where: { athleteId: req.params.id },
      include: { doctor: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, data: meds });
  } catch (err) { next(err); }
});

// PUT /medications/:id
router.put('/:id', requireRole('doctor'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const med = await prisma.medicationRecord.update({
      where: { id: req.params.id },
      data: { ...req.body, startDate: req.body.startDate ? new Date(req.body.startDate) : undefined, endDate: req.body.endDate ? new Date(req.body.endDate) : undefined },
    });
    res.json({ success: true, data: med });
  } catch (err) { next(err); }
});

// POST /medications/:id/log — Athlete logs adherence
router.post('/:id/log', requireRole('athlete'), validateBody(adherenceSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const med = await prisma.medicationRecord.findFirst({ where: { id: req.params.id, athleteId: req.user!.userId } });
    if (!med) throw new AppError('Medication not found', 404);

    const adherenceLog = (med.adherenceLog as Record<string, any>) ?? {};
    adherenceLog[req.body.date] = { taken: req.body.taken, notes: req.body.notes };

    const updated = await prisma.medicationRecord.update({ where: { id: req.params.id }, data: { adherenceLog } });
    res.json({ success: true, data: updated });
  } catch (err) { next(err); }
});

// GET /medications/:id/adherence
router.get('/:id/adherence', requireAthleteAccess, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const med = await prisma.medicationRecord.findUnique({ where: { id: req.params.id } });
    if (!med) throw new AppError('Medication not found', 404);

    const log = (med.adherenceLog as Record<string, any>) ?? {};
    const dates = Object.keys(log);
    const taken = dates.filter(d => log[d].taken).length;
    const adherencePct = dates.length > 0 ? Math.round((taken / dates.length) * 100) : null;

    res.json({ success: true, data: { medication: med, adherenceLog: log, adherencePercentage: adherencePct } });
  } catch (err) { next(err); }
});

export default router;
