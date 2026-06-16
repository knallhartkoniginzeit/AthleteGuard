import { Router, Request, Response, NextFunction } from 'express';
import axios from 'axios';
import { authenticateJWT } from '../middleware/auth';
import { config } from '../config';
import { logger } from '../config/logger';

const router = Router();
router.use(authenticateJWT);

const forwardToAI = async (path: string, body: any) => {
  const response = await axios.post(`${config.aiService.url}${path}`, body, {
    timeout: 30000,
    headers: { 'Content-Type': 'application/json' },
  });
  return response.data;
};

// POST /ai/mobility-analysis
router.post('/mobility-analysis', async (req: Request, res: Response, next: NextFunction) => {
  try {
    logger.info('[AI Proxy] Forwarding mobility analysis request');
    const result = await forwardToAI('/analyze/mobility', req.body);
    res.json({ success: true, data: result });
  } catch (err: any) {
    if (err.code === 'ECONNREFUSED' || err.code === 'ETIMEDOUT') {
      res.status(503).json({ success: false, message: 'AI service temporarily unavailable. Please try again shortly.' });
    } else {
      next(err);
    }
  }
});

// POST /ai/severity-prediction
router.post('/severity-prediction', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await forwardToAI('/analyze/severity', req.body);
    res.json({ success: true, data: result });
  } catch (err: any) {
    if (err.code === 'ECONNREFUSED') {
      res.status(503).json({ success: false, message: 'AI service unavailable' });
    } else { next(err); }
  }
});

// POST /ai/recovery-prediction
router.post('/recovery-prediction', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await forwardToAI('/predict/recovery', req.body);
    res.json({ success: true, data: result });
  } catch (err: any) {
    if (err.code === 'ECONNREFUSED') {
      res.status(503).json({ success: false, message: 'AI service unavailable' });
    } else { next(err); }
  }
});

// POST /ai/exercise-recommendations
router.post('/exercise-recommendations', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await forwardToAI('/recommend/exercises', req.body);
    res.json({ success: true, data: result });
  } catch (err: any) {
    if (err.code === 'ECONNREFUSED') {
      res.status(503).json({ success: false, message: 'AI service unavailable' });
    } else { next(err); }
  }
});

// POST /ai/reinjury-risk
router.post('/reinjury-risk', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await forwardToAI('/analyze/reinjury-risk', req.body);
    res.json({ success: true, data: result });
  } catch (err: any) {
    if (err.code === 'ECONNREFUSED') {
      res.status(503).json({ success: false, message: 'AI service unavailable' });
    } else { next(err); }
  }
});

export default router;
