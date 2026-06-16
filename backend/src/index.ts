import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { config } from './config';
import { logger } from './config/logger';
import { errorHandler, notFound } from './middleware/errorHandler';
import { auditLogger, rateLimiterMiddleware, requestLogger } from './middleware/auditLogger';

// Routers
import authRouter from './auth/auth.router';
import usersRouter from './users/users.router';
import accessRouter from './access/access.router';
import injuriesRouter from './injuries/injuries.router';
import exercisesRouter from './exercises/exercises.router';
import progressRouter from './progress/progress.router';
import medicationsRouter from './medications/medications.router';
import mobilityRouter from './mobility/mobility.router';
import predictionsRouter from './predictions/predictions.router';
import calendarRouter from './calendar/calendar.router';
import notificationsRouter from './notifications/notifications.router';
import messagesRouter from './messages/messages.router';
import wearablesRouter from './wearables/wearables.router';
import doctorsRouter from './doctors/doctors.router';
import coachesRouter from './coaches/coaches.router';
import aiRouter from './ai-proxy/ai.router';
import auditRouter from './audit/audit.router';

const app = express();

// ─── Security middleware ──────────────────────────────────────────────────────
app.use(helmet({ crossOriginEmbedderPolicy: false }));
app.use(cors({
  origin: [config.frontend.url, 'http://localhost:5173', 'http://localhost:3000'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(cookieParser());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// ─── Rate limiting ────────────────────────────────────────────────────────────
app.use(rateLimiterMiddleware(60_000, 100));

// ─── Logging ──────────────────────────────────────────────────────────────────
app.use(requestLogger);
app.use(auditLogger);

// ─── Health check ─────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({ status: 'healthy', service: 'arip-backend', timestamp: new Date().toISOString(), version: '1.0.0' });
});

// ─── API Routes ───────────────────────────────────────────────────────────────
app.use('/auth', authRouter);
app.use('/users', usersRouter);
app.use('/access', accessRouter);
app.use('/injuries', injuriesRouter);
app.use('/exercises', exercisesRouter);
app.use('/exercise-logs', exercisesRouter);
app.use('/progress', progressRouter);
app.use('/medications', medicationsRouter);
app.use('/mobility', mobilityRouter);
app.use('/predictions', predictionsRouter);
app.use('/calendar', calendarRouter);
app.use('/notifications', notificationsRouter);
app.use('/messages', messagesRouter);
app.use('/wearables', wearablesRouter);
app.use('/doctors', doctorsRouter);
app.use('/coaches', coachesRouter);
app.use('/ai', aiRouter);
app.use('/audit', auditRouter);

// ─── 404 + Error handling ─────────────────────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

// ─── Start server ─────────────────────────────────────────────────────────────
const server = app.listen(config.port, () => {
  logger.info(`🚀 ARIP Backend running on port ${config.port} [${config.nodeEnv}]`);
  logger.info(`📚 Health: http://localhost:${config.port}/health`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received — shutting down gracefully');
  server.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
});

export default app;
