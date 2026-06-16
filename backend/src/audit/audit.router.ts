import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../utils/prisma';
import { authenticateJWT } from '../middleware/auth';

const router = Router();
router.use(authenticateJWT);

// GET /audit/my-records — Athlete sees who accessed their data
router.get('/my-records', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const logs = await prisma.auditLog.findMany({
      where: { targetId: req.user!.userId },
      include: { actor: { select: { name: true, email: true, role: true } } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    res.json({ success: true, data: logs });
  } catch (err) { next(err); }
});

export default router;
