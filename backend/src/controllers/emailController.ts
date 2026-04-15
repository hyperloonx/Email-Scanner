import { Response } from 'express';
import { prisma } from '../config/database';
import { AuthRequest } from '../middleware/auth';
import { scanEmails } from '../services/scanService';
import { analyzeEmail } from '../services/aiService';

type PriorityGroupByResult = { aiPriority: string; _count: { aiPriority: number } };
type CategoryGroupByResult = { aiCategory: string | null; _count: { aiCategory: number } };

export async function getEmails(req: AuthRequest, res: Response) {
  try {
    const {
      page = '1',
      limit = '20',
      priority,
      category,
      search,
      unread,
    } = req.query;

    const pageNum = parseInt(page as string, 10);
    const limitNum = Math.min(parseInt(limit as string, 10), 100);
    const skip = (pageNum - 1) * limitNum;

    const where: any = { userId: req.userId! };
    if (priority) where.aiPriority = priority;
    if (category) where.aiCategory = category;
    if (unread === 'true') where.isRead = false;
    if (search) {
      where.OR = [
        { subject: { contains: search as string, mode: 'insensitive' } },
        { fromEmail: { contains: search as string, mode: 'insensitive' } },
        { fromName: { contains: search as string, mode: 'insensitive' } },
        { aiSummary: { contains: search as string, mode: 'insensitive' } },
      ];
    }

    const [emails, total] = await Promise.all([
      prisma.email.findMany({
        where,
        orderBy: { receivedAt: 'desc' },
        skip,
        take: limitNum,
        select: {
          id: true,
          gmailMessageId: true,
          subject: true,
          fromEmail: true,
          fromName: true,
          snippet: true,
          labels: true,
          hasAttachments: true,
          isRead: true,
          isStarred: true,
          receivedAt: true,
          aiSummary: true,
          aiPriority: true,
          aiCategory: true,
          aiActionItems: true,
          aiSentiment: true,
          aiKeywords: true,
          analyzedAt: true,
        },
      }),
      prisma.email.count({ where }),
    ]);

    res.json({
      emails,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    console.error('getEmails error:', error);
    res.status(500).json({ error: 'Failed to fetch emails' });
  }
}

export async function getEmailById(req: AuthRequest, res: Response) {
  try {
    const email = await prisma.email.findFirst({
      where: { id: req.params.id, userId: req.userId! },
    });

    if (!email) return res.status(404).json({ error: 'Email not found' });
    res.json(email);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch email' });
  }
}

export async function triggerScan(req: AuthRequest, res: Response) {
  try {
    const result = await scanEmails(req.userId!);
    res.json({ success: true, ...result });
  } catch (error) {
    console.error('Scan error:', error);
    res.status(500).json({ error: 'Scan failed', details: String(error) });
  }
}

export async function analyzeEmailById(req: AuthRequest, res: Response) {
  try {
    const email = await prisma.email.findFirst({
      where: { id: req.params.id, userId: req.userId! },
    });

    if (!email) return res.status(404).json({ error: 'Email not found' });

    const analysis = await analyzeEmail(
      email.subject,
      email.fromEmail,
      email.fromName || '',
      email.bodyText || '',
      email.snippet || ''
    );

    const updated = await prisma.email.update({
      where: { id: email.id },
      data: {
        aiSummary: analysis.summary,
        aiPriority: analysis.priority,
        aiCategory: analysis.category,
        aiActionItems: analysis.actionItems,
        aiSentiment: analysis.sentiment,
        aiKeywords: analysis.keywords,
        analyzedAt: new Date(),
      },
    });

    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: 'Analysis failed' });
  }
}

export async function getDashboardStats(req: AuthRequest, res: Response) {
  try {
    const userId = req.userId!;

    const [
      totalEmails,
      unreadEmails,
      priorityBreakdown,
      categoryBreakdown,
      recentScans,
    ] = await Promise.all([
      prisma.email.count({ where: { userId } }),
      prisma.email.count({ where: { userId, isRead: false } }),
      prisma.email.groupBy({
        by: ['aiPriority'],
        where: { userId },
        _count: { aiPriority: true },
      }),
      prisma.email.groupBy({
        by: ['aiCategory'],
        where: { userId },
        _count: { aiCategory: true },
      }),
      prisma.scanJob.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: {
          id: true,
          status: true,
          emailsFound: true,
          emailsProcessed: true,
          startedAt: true,
          completedAt: true,
        },
      }),
    ]);

    res.json({
      totalEmails,
      unreadEmails,
      priorityBreakdown: priorityBreakdown.map((p: PriorityGroupByResult) => ({
        priority: p.aiPriority,
        count: p._count.aiPriority,
      })),
      categoryBreakdown: categoryBreakdown
        .filter((c: CategoryGroupByResult) => c.aiCategory)
        .map((c: CategoryGroupByResult) => ({
          category: c.aiCategory,
          count: c._count.aiCategory,
        })),
      recentScans,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
}

export async function getPriorityInbox(req: AuthRequest, res: Response) {
  try {
    const emails = await prisma.email.findMany({
      where: {
        userId: req.userId!,
        aiPriority: { in: ['URGENT', 'HIGH'] },
      },
      orderBy: [{ aiPriority: 'asc' }, { receivedAt: 'desc' }],
      take: 50,
      select: {
        id: true,
        subject: true,
        fromEmail: true,
        fromName: true,
        snippet: true,
        receivedAt: true,
        aiSummary: true,
        aiPriority: true,
        aiCategory: true,
        aiActionItems: true,
        isRead: true,
      },
    });

    res.json(emails);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch priority inbox' });
  }
}
