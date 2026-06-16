import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../utils/prisma';
import { authenticateJWT, requireRole } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

const router = Router();
router.use(authenticateJWT, requireRole('doctor'));

// GET /doctors/athletes — all assigned athletes
router.get('/athletes', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const permissions = await prisma.accessPermission.findMany({
      where: { grantedToId: req.user!.userId, role: 'doctor', status: 'accepted' },
      include: {
        athlete: {
          include: {
            athleteProfile: true,
            injuriesAsAthlete: { where: { isActive: true }, orderBy: { createdAt: 'desc' }, take: 1 },
            progressRecords: { orderBy: { recordedAt: 'desc' }, take: 1 },
            recoveryPredictions: { orderBy: { predictedAt: 'desc' }, take: 1 },
            mobilityAssessments: { orderBy: { assessedAt: 'desc' }, take: 1 },
          },
        },
      },
    });

    const athletes = permissions.map(p => {
      const a = p.athlete;
      const injury = a.injuriesAsAthlete[0];
      const progress = a.progressRecords[0];
      const prediction = a.recoveryPredictions[0];
      const mobility = a.mobilityAssessments[0];
      return {
        id: a.id, name: a.name, email: a.email, profilePhotoUrl: a.profilePhotoUrl,
        sport: a.athleteProfile?.sport,
        injury: injury ? { type: injury.injuryType, severity: injury.severity, date: injury.injuryDate } : null,
        recoveryPercentage: prediction?.recoveryPercentage ?? null,
        mobilityScore: mobility?.mobilityPercentage ?? progress?.mobilityScore ?? null,
        painLevel: progress?.painLevel ?? null,
        daysSinceInjury: injury?.injuryDate ? Math.floor((Date.now() - new Date(injury.injuryDate).getTime()) / 86400000) : null,
        lastAssessment: mobility?.assessedAt ?? null,
        predictedRecoveryDate: prediction?.predictedRecoveryDate ?? null,
        permissionId: p.id,
      };
    });

    res.json({ success: true, data: athletes });
  } catch (err) { next(err); }
});

// GET /doctors/dashboard — aggregate stats
router.get('/dashboard', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const doctorId = req.user!.userId;
    const permissions = await prisma.accessPermission.findMany({
      where: { grantedToId: doctorId, role: 'doctor', status: 'accepted' },
      select: { athleteId: true },
    });
    const athleteIds = permissions.map(p => p.athleteId);

    const [injuries, predictions, upcomingReviews] = await Promise.all([
      prisma.injury.findMany({ where: { athleteId: { in: athleteIds }, isActive: true }, select: { severity: true } }),
      prisma.recoveryPrediction.findMany({ where: { athleteId: { in: athleteIds } }, orderBy: { predictedAt: 'desc' }, distinct: ['athleteId'], select: { recoveryPercentage: true, athleteId: true } }),
      prisma.calendarEvent.findMany({ where: { athleteId: { in: athleteIds }, eventType: 'appointment', scheduledAt: { gte: new Date(), lte: new Date(Date.now() + 7 * 86400000) } } }),
    ]);

    const severeCount = injuries.filter(i => i.severity === 'severe').length;
    const avgRecovery = predictions.length > 0
      ? Math.round(predictions.reduce((s, p) => s + (p.recoveryPercentage ?? 0), 0) / predictions.length)
      : 0;
    const onTrack = predictions.filter(p => (p.recoveryPercentage ?? 0) >= 50).length;

    res.json({
      success: true,
      data: {
        totalAthletes: athleteIds.length,
        severeCount,
        onTrackCount: onTrack,
        upcomingReviewsCount: upcomingReviews.length,
        avgRecoveryPercentage: avgRecovery,
        upcomingReviews,
      },
    });
  } catch (err) { next(err); }
});

// POST /doctors/reports/:athleteId — generate PDF summary (JSON for now, PDF via frontend)
router.post('/reports/:athleteId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { athleteId } = req.params;
    const [user, injuries, progress, mobility, medications, predictions] = await Promise.all([
      prisma.user.findUnique({ where: { id: athleteId }, include: { athleteProfile: true } }),
      prisma.injury.findMany({ where: { athleteId } }),
      prisma.progressRecord.findMany({ where: { athleteId }, orderBy: { recordedAt: 'desc' }, take: 30 }),
      prisma.mobilityAssessment.findMany({ where: { athleteId }, orderBy: { assessedAt: 'desc' }, take: 10 }),
      prisma.medicationRecord.findMany({ where: { athleteId } }),
      prisma.recoveryPrediction.findMany({ where: { athleteId }, orderBy: { predictedAt: 'desc' }, take: 1 }),
    ]);

    if (!user) throw new AppError('Athlete not found', 404);

    res.json({
      success: true,
      data: {
        reportGeneratedAt: new Date().toISOString(),
        generatedBy: req.user!.email,
        athlete: user,
        injuries,
        latestPrediction: predictions[0] ?? null,
        progressSummary: {
          records: progress,
          latestPain: progress[0]?.painLevel,
          latestMobility: progress[0]?.mobilityScore,
          latestStrength: progress[0]?.strengthScore,
        },
        mobilityHistory: mobility,
        medications,
      },
    });
  } catch (err) { next(err); }
});

export default router;
