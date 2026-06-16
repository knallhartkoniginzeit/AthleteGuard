import { Router, Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import axios from 'axios';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { prisma } from '../utils/prisma';
import { config } from '../config';
import { AppError, validateBody } from '../middleware/errorHandler';
import { logger } from '../config/logger';

const router = Router();

// ─── Token generation helpers ─────────────────────────────────────────────────

const generateAccessToken = (payload: { userId: string; email: string; role: string }) =>
  jwt.sign(payload, config.jwt.secret, { expiresIn: config.jwt.accessExpiry });

const generateRefreshToken = (payload: { userId: string }) =>
  jwt.sign(payload, config.jwt.refreshSecret, { expiresIn: config.jwt.refreshExpiry });

// ─── Zod schemas ──────────────────────────────────────────────────────────────

const googleAuthSchema = z.object({
  idToken: z.string().min(1, 'Google ID token is required'),
  role: z.enum(['athlete', 'doctor', 'coach']).optional(),
});

const refreshSchema = z.object({});

// ─── POST /auth/google ────────────────────────────────────────────────────────

router.post('/google', validateBody(googleAuthSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { idToken, role } = req.body;

    // Verify token with Google
    const googleRes = await axios.get(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${idToken}`
    );
    const { sub: googleId, email, name, picture } = googleRes.data;

    if (!email) throw new AppError('Invalid Google token', 401);

    let user = await prisma.user.findUnique({ where: { googleId } });

    // New user — create with role
    if (!user) {
      if (!role) {
        return res.status(200).json({
          success: true,
          requiresRole: true,
          message: 'Please select your role to complete registration',
        });
      }

      user = await prisma.user.create({
        data: {
          id: uuidv4(),
          email,
          name: name ?? email.split('@')[0],
          googleId,
          profilePhotoUrl: picture,
          role,
          ...(role === 'athlete' && { athleteProfile: { create: {} } }),
          ...(role === 'doctor' && { doctorProfile: { create: {} } }),
          ...(role === 'coach' && { coachProfile: { create: {} } }),
        },
      });

      logger.info(`New user registered: ${user.email} as ${role}`);
    }

    // Generate tokens
    const accessToken = generateAccessToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });
    const refreshToken = generateRefreshToken({ userId: user.id });

    // Set refresh token in HttpOnly cookie
    res.cookie('refresh_token', refreshToken, {
      httpOnly: true,
      secure: config.nodeEnv === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    return res.status(200).json({
      success: true,
      data: {
        accessToken,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          profilePhotoUrl: user.profilePhotoUrl,
        },
      },
    });
  } catch (err: any) {
    if (err.response?.status === 400) {
      return next(new AppError('Invalid Google ID token', 401));
    }
    next(err);
  }
});

// ─── POST /auth/refresh ───────────────────────────────────────────────────────

router.post('/refresh', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const refreshToken = req.cookies?.refresh_token;
    if (!refreshToken) throw new AppError('No refresh token', 401);

    const payload = jwt.verify(refreshToken, config.jwt.refreshSecret) as { userId: string };

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { id: true, email: true, role: true },
    });

    if (!user) throw new AppError('User not found', 401);

    const accessToken = generateAccessToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    // Rotate refresh token
    const newRefreshToken = generateRefreshToken({ userId: user.id });
    res.cookie('refresh_token', newRefreshToken, {
      httpOnly: true,
      secure: config.nodeEnv === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.json({ success: true, data: { accessToken } });
  } catch (err) {
    if (err instanceof jwt.JsonWebTokenError) {
      next(new AppError('Invalid refresh token', 401));
    } else {
      next(err);
    }
  }
});

// ─── POST /auth/logout ────────────────────────────────────────────────────────

router.post('/logout', (req: Request, res: Response) => {
  res.clearCookie('refresh_token');
  res.json({ success: true, message: 'Logged out successfully' });
});

export default router;
