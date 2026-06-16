import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../utils/prisma';
import { authenticateJWT } from '../middleware/auth';
import { AppError, validateBody } from '../middleware/errorHandler';

const router = Router();
router.use(authenticateJWT);

const updateProfileSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  profilePhotoUrl: z.string().url().optional(),
  notificationPrefs: z.record(z.any()).optional(),
  // Athlete fields
  sport: z.string().optional(),
  age: z.number().int().min(10).max(100).optional(),
  heightCm: z.number().positive().optional(),
  weightKg: z.number().positive().optional(),
  medicalHistory: z.string().optional(),
  emergencyContact: z.string().optional(),
  // Doctor fields
  specialization: z.string().optional(),
  licenseNumber: z.string().optional(),
  hospitalAffiliation: z.string().optional(),
  // Coach fields
  teamName: z.string().optional(),
  sportFocus: z.string().optional(),
});

// GET /users/me
router.get('/me', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      include: {
        athleteProfile: true,
        doctorProfile: true,
        coachProfile: true,
      },
    });
    if (!user) throw new AppError('User not found', 404);
    res.json({ success: true, data: user });
  } catch (err) { next(err); }
});

// PUT /users/me
router.put('/me', validateBody(updateProfileSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, profilePhotoUrl, notificationPrefs,
      sport, age, heightCm, weightKg, medicalHistory, emergencyContact,
      specialization, licenseNumber, hospitalAffiliation,
      teamName, sportFocus } = req.body;

    const userId = req.user!.userId;
    const role = req.user!.role;

    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        ...(name && { name }),
        ...(profilePhotoUrl && { profilePhotoUrl }),
        ...(notificationPrefs && { notificationPrefs }),
        ...(role === 'athlete' && { athleteProfile: { update: { sport, age, heightCm, weightKg, medicalHistory, emergencyContact } } }),
        ...(role === 'doctor' && { doctorProfile: { update: { specialization, licenseNumber, hospitalAffiliation } } }),
        ...(role === 'coach' && { coachProfile: { update: { teamName, sportFocus } } }),
      },
      include: { athleteProfile: true, doctorProfile: true, coachProfile: true },
    });

    res.json({ success: true, data: user });
  } catch (err) { next(err); }
});

// GET /users/me/export — GDPR data portability
router.get('/me/export', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const [user, injuries, progress, mobility, medications, exerciseLogs, wearable, messages] = await Promise.all([
      prisma.user.findUnique({ where: { id: userId }, include: { athleteProfile: true } }),
      prisma.injury.findMany({ where: { athleteId: userId } }),
      prisma.progressRecord.findMany({ where: { athleteId: userId } }),
      prisma.mobilityAssessment.findMany({ where: { athleteId: userId } }),
      prisma.medicationRecord.findMany({ where: { athleteId: userId } }),
      prisma.exerciseLog.findMany({ where: { athleteId: userId } }),
      prisma.wearableData.findMany({ where: { athleteId: userId } }),
      prisma.message.findMany({ where: { OR: [{ senderId: userId }, { receiverId: userId }] } }),
    ]);

    res.setHeader('Content-Disposition', 'attachment; filename="arip-export.json"');
    res.json({
      exportedAt: new Date().toISOString(),
      user, injuries, progress, mobility, medications, exerciseLogs, wearable, messages,
    });
  } catch (err) { next(err); }
});

// DELETE /users/me
router.delete('/me', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    // Soft delete — anonymise, schedule hard delete in 30 days
    await prisma.user.update({
      where: { id: userId },
      data: {
        email: `deleted_${userId}@arip.deleted`,
        name: 'Deleted User',
        googleId: null,
        profilePhotoUrl: null,
      },
    });
    res.clearCookie('refresh_token');
    res.json({ success: true, message: 'Account deletion scheduled. Your data will be removed within 30 days.' });
  } catch (err) { next(err); }
});

export default router;
