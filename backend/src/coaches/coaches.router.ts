import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../utils/prisma';
import { authenticateJWT, requireRole } from '../middleware/auth';

const router = Router();
router.use(authenticateJWT, requireRole('coach'));

// GET /coaches/athletes
router.get('/athletes', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const permissions = await prisma.accessPermission.findMany({
      where: { grantedToId: req.user!.userId, role: 'coach', status: 'accepted' },
      include: {
        athlete: {
          include: {
            athleteProfile: true,
            injuriesAsAthlete: { where: { isActive: true }, take: 1 },
            recoveryPredictions: { orderBy: { predictedAt: 'desc' }, take: 1 },
            mobilityAssessments: { orderBy: { assessedAt: 'desc' }, take: 1 },
            exerciseLogs: {
              where: { createdAt: { gte: new Date(Date.now() - 7 * 86400000) } },
              select: { status: true },
            },
          },
        },
      },
    });

    const athletes = permissions.map(p => {
      const a = p.athlete;
      const logs = a.exerciseLogs;
      const completed = logs.filter((l: any) => l.status === 'completed').length;
      const compliance = logs.length > 0 ? Math.round((completed / logs.length) * 100) : null;
      const prediction = a.recoveryPredictions[0];
      const mobility = a.mobilityAssessments[0];

      return {
        id: a.id, name: a.name, email: a.email, profilePhotoUrl: a.profilePhotoUrl,
        sport: a.athleteProfile?.sport,
        injury: a.injuriesAsAthlete[0] ? { type: a.injuriesAsAthlete[0].injuryType, severity: a.injuriesAsAthlete[0].severity } : null,
        recoveryPercentage: prediction?.recoveryPercentage ?? null,
        returnToPlayDate: prediction?.returnToPlayDate ?? null,
        mobilityScore: mobility?.mobilityPercentage ?? null,
        reinjuryRisk: mobility?.reinjuryRisk ?? null,
        exerciseComplianceRate: compliance,
        permissionId: p.id,
      };
    });

    res.json({ success: true, data: athletes });
  } catch (err) { next(err); }
});

// GET /coaches/dashboard
router.get('/dashboard', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const permissions = await prisma.accessPermission.findMany({
      where: { grantedToId: req.user!.userId, role: 'coach', status: 'accepted' },
      select: { athleteId: true },
    });
    const athleteIds = permissions.map(p => p.athleteId);

    const predictions = await prisma.recoveryPrediction.findMany({
      where: { athleteId: { in: athleteIds } },
      orderBy: { predictedAt: 'desc' },
      distinct: ['athleteId'],
    });

    const mobility = await prisma.mobilityAssessment.findMany({
      where: { athleteId: { in: athleteIds } },
      orderBy: { assessedAt: 'desc' },
      distinct: ['athleteId'],
    });

    const avgRecovery = predictions.length ? Math.round(predictions.reduce((s, p) => s + (p.recoveryPercentage ?? 0), 0) / predictions.length) : 0;
    const avgMobility = mobility.length ? Math.round(mobility.reduce((s, m) => s + (m.mobilityPercentage ?? 0), 0) / mobility.length) : 0;
    const readyToPlay = predictions.filter(p => (p.recoveryPercentage ?? 0) >= 90).length;

    res.json({
      success: true,
      data: { totalAthletes: athleteIds.length, avgRecoveryPercentage: avgRecovery, avgMobilityScore: avgMobility, readyToPlayCount: readyToPlay },
    });
  } catch (err) { next(err); }
});

export default router;
