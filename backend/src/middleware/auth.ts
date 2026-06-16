import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { prisma } from '../utils/prisma';
import { AppError } from './errorHandler';

export interface AuthPayload {
  userId: string;
  email: string;
  role: string;
  iat?: number;
  exp?: number;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthPayload;
    }
  }
}

export const authenticateJWT = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      throw new AppError('No token provided', 401);
    }

    const token = authHeader.substring(7);
    const payload = jwt.verify(token, config.jwt.secret) as AuthPayload;

    // Verify user still exists
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { id: true, email: true, role: true },
    });

    if (!user) {
      throw new AppError('User not found', 401);
    }

    req.user = { userId: user.id, email: user.email, role: user.role };
    next();
  } catch (err) {
    if (err instanceof jwt.JsonWebTokenError) {
      next(new AppError('Invalid token', 401));
    } else if (err instanceof jwt.TokenExpiredError) {
      next(new AppError('Token expired', 401));
    } else {
      next(err);
    }
  }
};

export const requireRole = (...roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError('Not authenticated', 401));
      return;
    }
    if (!roles.includes(req.user.role)) {
      next(new AppError(`Access denied. Required role: ${roles.join(' or ')}`, 403));
      return;
    }
    next();
  };
};

export const requireAthleteAccess = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      throw new AppError('Not authenticated', 401);
    }

    const athleteId = req.params.athleteId || req.params.id || req.body.athleteId;

    // Athletes can always access their own data
    if (req.user.role === 'athlete') {
      if (req.user.userId !== athleteId && athleteId) {
        throw new AppError('Cannot access another athlete\'s data', 403);
      }
      next();
      return;
    }

    // Doctors and coaches must have accepted access permission
    if (!athleteId) {
      next();
      return;
    }

    const permission = await prisma.accessPermission.findFirst({
      where: {
        athleteId,
        grantedToId: req.user.userId,
        status: 'accepted',
      },
    });

    if (!permission) {
      throw new AppError('No access permission for this athlete', 403);
    }

    next();
  } catch (err) {
    next(err);
  }
};
