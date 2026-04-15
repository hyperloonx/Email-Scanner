import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { prisma } from '../config/database';
import { z } from 'zod';

const settingsSchema = z.object({
  scanFrequency: z.number().min(5).max(1440).optional(),
  maxEmailsPerScan: z.number().min(10).max(500).optional(),
  autoSummarize: z.boolean().optional(),
  priorityEnabled: z.boolean().optional(),
  notificationsEnabled: z.boolean().optional(),
});

export async function getSettings(req: AuthRequest, res: Response) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId! },
      select: {
        scanFrequency: true,
        maxEmailsPerScan: true,
        autoSummarize: true,
        priorityEnabled: true,
        notificationsEnabled: true,
      },
    });

    res.json(user);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch settings' });
  }
}

export async function updateSettings(req: AuthRequest, res: Response) {
  try {
    const parsed = settingsSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid settings', details: parsed.error.errors });
    }

    const user = await prisma.user.update({
      where: { id: req.userId! },
      data: parsed.data,
      select: {
        scanFrequency: true,
        maxEmailsPerScan: true,
        autoSummarize: true,
        priorityEnabled: true,
        notificationsEnabled: true,
      },
    });

    res.json(user);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update settings' });
  }
}
