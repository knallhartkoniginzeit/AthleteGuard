import { Request, Response, NextFunction } from 'express';
import { prisma } from '../utils/prisma';
import { logger } from '../config/logger';

const MUTATING_METHODS = ['POST', 'PUT', 'PATCH', 'DELETE'];

export const auditLogger = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  if (!MUTATING_METHODS.includes(req.method)) {
    next();
    return;
  }

  const originalSend = res.json.bind(res);
  res.json = function (body: any) {
    if (res.statusCode < 400 && req.user) {
      setImmediate(async () => {
        try {
          // Derive target table from path
          const pathParts = req.path.split('/').filter(Boolean);
          const targetTable = pathParts[0] ?? 'unknown';

          await prisma.auditLog.create({
            data: {
              actorId: req.user!.userId,
              action: `${req.method}_${targetTable.toUpperCase().replace(/-/g, '_')}`,
              targetTable,
              targetId: body?.data?.id ?? req.params.id ?? undefined,
              ipAddress: req.ip ?? req.socket.remoteAddress,
              userAgent: req.headers['user-agent'],
              metadata: {
                method: req.method,
                path: req.path,
                statusCode: res.statusCode,
              },
            },
          });
        } catch (err) {
          logger.warn('[Audit] Failed to write audit log:', err);
        }
      });
    }
    return originalSend(body);
  };

  next();
};

export const rateLimiterMiddleware = (
  windowMs = 60_000,
  max = 100
) => {
  // Simple in-memory rate limiter (use Redis in production)
  const requests = new Map<string, { count: number; resetAt: number }>();

  return (req: Request, res: Response, next: NextFunction): void => {
    const ip = req.ip ?? 'unknown';
    const now = Date.now();
    const record = requests.get(ip);

    if (!record || now > record.resetAt) {
      requests.set(ip, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }

    record.count++;
    if (record.count > max) {
      res.status(429).json({
        success: false,
        message: 'Too many requests. Please try again in a moment.',
        retryAfter: Math.ceil((record.resetAt - now) / 1000),
      });
      return;
    }

    next();
  };
};

export const requestLogger = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    const level = res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info';
    logger[level](
      `${req.method} ${req.path} ${res.statusCode} — ${duration}ms`,
      { ip: req.ip, userId: req.user?.userId }
    );
  });
  next();
};
