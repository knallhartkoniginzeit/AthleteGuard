import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { prisma } from '../utils/prisma';
import { authenticateJWT } from '../middleware/auth';
import { validateBody } from '../middleware/errorHandler';

const router = Router();
router.use(authenticateJWT);

const sendMessageSchema = z.object({
  receiverId: z.string().uuid(),
  content: z.string().min(1).max(2000),
});

// GET /messages/threads — all conversations
router.get('/threads', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const messages = await prisma.message.findMany({
      where: { OR: [{ senderId: userId }, { receiverId: userId }] },
      include: {
        sender: { select: { id: true, name: true, role: true, profilePhotoUrl: true } },
        receiver: { select: { id: true, name: true, role: true, profilePhotoUrl: true } },
      },
      orderBy: { sentAt: 'desc' },
    });

    // Group into threads by conversation partner
    const threads = new Map<string, any>();
    for (const msg of messages) {
      const partnerId = msg.senderId === userId ? msg.receiverId : msg.senderId;
      const partner = msg.senderId === userId ? msg.receiver : msg.sender;
      if (!threads.has(partnerId)) {
        threads.set(partnerId, { partner, lastMessage: msg, unread: 0 });
      }
      if (!msg.isRead && msg.receiverId === userId) {
        threads.get(partnerId).unread++;
      }
    }

    res.json({ success: true, data: Array.from(threads.values()) });
  } catch (err) { next(err); }
});

// GET /messages/:userId — conversation with user
router.get('/:userId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const myId = req.user!.userId;
    const otherId = req.params.userId;

    const messages = await prisma.message.findMany({
      where: { OR: [{ senderId: myId, receiverId: otherId }, { senderId: otherId, receiverId: myId }] },
      include: {
        sender: { select: { id: true, name: true, profilePhotoUrl: true } },
      },
      orderBy: { sentAt: 'asc' },
    });

    // Mark received messages as read
    await prisma.message.updateMany({
      where: { senderId: otherId, receiverId: myId, isRead: false },
      data: { isRead: true },
    });

    res.json({ success: true, data: messages });
  } catch (err) { next(err); }
});

// POST /messages
router.post('/', validateBody(sendMessageSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { receiverId, content } = req.body;
    const msg = await prisma.message.create({
      data: { id: uuidv4(), senderId: req.user!.userId, receiverId, content },
      include: { sender: { select: { id: true, name: true, profilePhotoUrl: true } } },
    });

    await prisma.notification.create({
      data: { id: uuidv4(), userId: receiverId, type: 'message', title: 'New Message', body: `${msg.sender.name}: ${content.substring(0, 80)}${content.length > 80 ? '...' : ''}`, sentVia: { email: false, push: true, in_app: true } },
    });

    res.status(201).json({ success: true, data: msg });
  } catch (err) { next(err); }
});

export default router;
