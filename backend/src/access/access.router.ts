import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { prisma } from '../utils/prisma';
import { authenticateJWT, requireRole } from '../middleware/auth';
import { AppError, validateBody } from '../middleware/errorHandler';
import { sendEmail, invitationEmail } from '../utils/email';
import { config } from '../config';
import crypto from 'crypto';

const router = Router();
router.use(authenticateJWT);

const inviteSchema = z.object({
  email: z.string().email(),
  role: z.enum(['doctor', 'coach']),
});

// POST /access/invite — Athlete invites doctor or coach
router.post('/invite', requireRole('athlete'), validateBody(inviteSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, role } = req.body;
    const athleteId = req.user!.userId;

    // Find or register the invitee
    let invitee = await prisma.user.findUnique({ where: { email } });
    if (!invitee) {
      invitee = await prisma.user.create({
        data: { id: uuidv4(), email, role, name: email.split('@')[0] },
      });
    }

    if (invitee.role !== role) {
      throw new AppError(`This email is registered as a ${invitee.role}, not a ${role}`, 400);
    }

    // Check existing permission
    const existing = await prisma.accessPermission.findFirst({
      where: { athleteId, grantedToId: invitee.id, status: { in: ['pending', 'accepted'] } },
    });
    if (existing) throw new AppError('Invitation already sent or access already granted', 409);

    const token = crypto.randomBytes(32).toString('hex');
    const permission = await prisma.accessPermission.create({
      data: {
        id: uuidv4(),
        athleteId,
        grantedToId: invitee.id,
        role,
        status: 'pending',
        inviteToken: token,
        invitedAt: new Date(),
      },
    });

    const athlete = await prisma.user.findUnique({ where: { id: athleteId }, select: { name: true } });
    const inviteLink = `${config.frontend.url}/invite/accept?token=${token}`;

    await sendEmail({
      ...invitationEmail({ toName: invitee.name ?? email, athleteName: athlete?.name ?? 'An athlete', role, inviteLink }),
      to: email,
    });

    await prisma.notification.create({
      data: { id: uuidv4(), userId: invitee.id, type: 'invitation', title: 'New Access Invitation', body: `${athlete?.name} has invited you to their recovery team as their ${role}.`, sentVia: { email: true, push: false, in_app: true } },
    });

    res.status(201).json({ success: true, data: permission, message: 'Invitation sent successfully' });
  } catch (err) { next(err); }
});

// GET /access/invitations — Doctor/Coach sees pending invitations
router.get('/invitations', requireRole('doctor', 'coach'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const invitations = await prisma.accessPermission.findMany({
      where: { grantedToId: req.user!.userId, status: 'pending' },
      include: { athlete: { select: { id: true, name: true, email: true, profilePhotoUrl: true, athleteProfile: true } } },
      orderBy: { invitedAt: 'desc' },
    });
    res.json({ success: true, data: invitations });
  } catch (err) { next(err); }
});

// PUT /access/:id/accept
router.put('/:id/accept', requireRole('doctor', 'coach'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const token = req.query.token as string | undefined;

    const where = token
      ? { inviteToken: token }
      : { id, grantedToId: req.user!.userId };

    const perm = await prisma.accessPermission.findFirst({ where: where as any });
    if (!perm) throw new AppError('Invitation not found', 404);
    if (perm.status !== 'pending') throw new AppError('Invitation already responded to', 400);

    const updated = await prisma.accessPermission.update({
      where: { id: perm.id },
      data: { status: 'accepted', respondedAt: new Date() },
    });

    await prisma.notification.create({
      data: { id: uuidv4(), userId: perm.athleteId, type: 'invitation', title: 'Invitation Accepted', body: `Your ${perm.role} has accepted your invitation and can now view your recovery data.`, sentVia: { email: false, push: true, in_app: true } },
    });

    res.json({ success: true, data: updated });
  } catch (err) { next(err); }
});

// PUT /access/:id/reject
router.put('/:id/reject', requireRole('doctor', 'coach'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const perm = await prisma.accessPermission.findFirst({ where: { id: req.params.id, grantedToId: req.user!.userId } });
    if (!perm) throw new AppError('Invitation not found', 404);
    const updated = await prisma.accessPermission.update({ where: { id: req.params.id }, data: { status: 'rejected', respondedAt: new Date() } });
    res.json({ success: true, data: updated });
  } catch (err) { next(err); }
});

// PUT /access/:id/revoke — Athlete revokes access
router.put('/:id/revoke', requireRole('athlete'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const perm = await prisma.accessPermission.findFirst({ where: { id: req.params.id, athleteId: req.user!.userId } });
    if (!perm) throw new AppError('Permission not found', 404);
    const updated = await prisma.accessPermission.update({ where: { id: req.params.id }, data: { status: 'revoked', revokedAt: new Date() } });
    await prisma.notification.create({
      data: { id: uuidv4(), userId: perm.grantedToId, type: 'invitation', title: 'Access Revoked', body: 'An athlete has revoked your access to their recovery data.', sentVia: { email: false, push: false, in_app: true } },
    });
    res.json({ success: true, data: updated });
  } catch (err) { next(err); }
});

// GET /access/my-team
router.get('/my-team', requireRole('athlete'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const team = await prisma.accessPermission.findMany({
      where: { athleteId: req.user!.userId, status: 'accepted' },
      include: { grantedTo: { select: { id: true, name: true, email: true, role: true, profilePhotoUrl: true, doctorProfile: true, coachProfile: true } } },
    });
    res.json({ success: true, data: team });
  } catch (err) { next(err); }
});

export default router;
