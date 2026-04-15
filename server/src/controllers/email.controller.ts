import type { Request, Response } from "express";
import { PriorityLabel } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { fetchRecentGmailMessages } from "../services/gmail.js";
import { analyzeEmailWithAI } from "../services/ai.js";

const syncSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(25),
  forceReanalyze: z.boolean().optional().default(false),
});

const listSchema = z.object({
  limit: z.coerce.number().int().min(1).max(200).default(50),
  priority: z.nativeEnum(PriorityLabel).optional(),
});

function mapEmailForApi(
  email: {
    id: string;
    subject: string;
    fromAddress: string;
    toAddress: string;
    snippet: string;
    bodyText: string;
    receivedAt: Date;
  },
  analysis?: {
    summary: string;
    priorityScore: number;
    priorityLabel: PriorityLabel;
    rationale: string;
  }
) {
  return {
    id: email.id,
    subject: email.subject,
    fromAddress: email.fromAddress,
    toAddress: email.toAddress,
    snippet: email.snippet,
    bodyText: email.bodyText,
    receivedAt: email.receivedAt,
    analysis: analysis
      ? {
          summary: analysis.summary,
          priorityScore: analysis.priorityScore,
          priorityLabel: analysis.priorityLabel,
          rationale: analysis.rationale,
        }
      : null,
  };
}

export async function syncEmails(req: Request, res: Response) {
  if (!req.user) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const parsedBody = syncSchema.safeParse(req.body ?? {});
  if (!parsedBody.success) {
    res.status(400).json({ error: parsedBody.error.flatten() });
    return;
  }

  if (!req.user.accessToken || !req.user.refreshToken) {
    res.status(400).json({ error: "Google access is not fully configured for this user." });
    return;
  }

  const { limit, forceReanalyze } = parsedBody.data;
  const gmailSyncResult = await fetchRecentGmailMessages(
    {
      accessToken: req.user.accessToken,
      refreshToken: req.user.refreshToken,
    },
    limit
  );

  if (gmailSyncResult.refreshedAccessToken) {
    const updatedUser = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        accessToken: gmailSyncResult.refreshedAccessToken,
        tokenExpiry: gmailSyncResult.refreshedTokenExpiry ?? req.user.tokenExpiry,
      },
    });
    req.user = updatedUser;
  }

  const results = await Promise.all(
    gmailSyncResult.messages.map(async (message) => {
      const email = await prisma.email.upsert({
        where: {
          userId_gmailMessageId: {
            userId: req.user!.id,
            gmailMessageId: message.messageId,
          },
        },
        update: {
          threadId: message.threadId,
          fromAddress: message.fromAddress,
          toAddress: message.toAddress,
          subject: message.subject,
          snippet: message.snippet,
          bodyText: message.bodyText,
          receivedAt: message.receivedAt,
        },
        create: {
          userId: req.user!.id,
          gmailMessageId: message.messageId,
          threadId: message.threadId,
          fromAddress: message.fromAddress,
          toAddress: message.toAddress,
          subject: message.subject,
          snippet: message.snippet,
          bodyText: message.bodyText,
          receivedAt: message.receivedAt,
        },
      });

      let analysis = await prisma.emailAnalysis.findUnique({
        where: {
          userId_emailId: {
            userId: req.user!.id,
            emailId: email.id,
          },
        },
      });

      if (!analysis || forceReanalyze) {
        const aiResult = await analyzeEmailWithAI({
          subject: email.subject,
          fromAddress: email.fromAddress,
          bodyText: email.bodyText,
          snippet: email.snippet,
        });

        analysis = await prisma.emailAnalysis.upsert({
          where: {
            userId_emailId: {
              userId: req.user!.id,
              emailId: email.id,
            },
          },
          update: {
            summary: aiResult.summary,
            priorityScore: aiResult.priorityScore,
            priorityLabel: aiResult.priorityLabel,
            rationale: aiResult.rationale,
          },
          create: {
            userId: req.user!.id,
            emailId: email.id,
            summary: aiResult.summary,
            priorityScore: aiResult.priorityScore,
            priorityLabel: aiResult.priorityLabel,
            rationale: aiResult.rationale,
          },
        });
      }

      return mapEmailForApi(email, analysis ?? undefined);
    })
  );

  res.json({
    syncedCount: results.length,
    emails: results,
  });
}

export async function listEmails(req: Request, res: Response) {
  if (!req.user) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const parsedQuery = listSchema.safeParse(req.query);
  if (!parsedQuery.success) {
    res.status(400).json({ error: parsedQuery.error.flatten() });
    return;
  }

  const { limit, priority } = parsedQuery.data;
  const emails = await prisma.email.findMany({
    where: { userId: req.user.id },
    include: {
      analyses: {
        take: 1,
      },
    },
    orderBy: {
      receivedAt: "desc",
    },
    take: limit,
  });

  const mapped = emails
    .map((entry) => mapEmailForApi(entry, entry.analyses[0]))
    .filter((entry) => (priority ? entry.analysis?.priorityLabel === priority : true));

  res.json({
    count: mapped.length,
    emails: mapped,
  });
}

export async function listPriorityInbox(req: Request, res: Response) {
  if (!req.user) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const parsedQuery = listSchema.safeParse(req.query);
  if (!parsedQuery.success) {
    res.status(400).json({ error: parsedQuery.error.flatten() });
    return;
  }

  const { limit } = parsedQuery.data;
  const emails = await prisma.email.findMany({
    where: { userId: req.user.id },
    include: {
      analyses: {
        take: 1,
      },
    },
    take: limit,
  });

  const sorted = emails
    .map((entry) => mapEmailForApi(entry, entry.analyses[0]))
    .sort((a, b) => {
      const scoreA = a.analysis?.priorityScore ?? 0;
      const scoreB = b.analysis?.priorityScore ?? 0;
      if (scoreB !== scoreA) {
        return scoreB - scoreA;
      }
      return new Date(b.receivedAt).getTime() - new Date(a.receivedAt).getTime();
    });

  res.json({
    count: sorted.length,
    emails: sorted,
  });
}

export async function analyzeSingleEmail(req: Request, res: Response) {
  if (!req.user) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const rawEmailId = req.params.emailId;
  const emailId = Array.isArray(rawEmailId) ? rawEmailId[0] : rawEmailId;
  if (!emailId) {
    res.status(400).json({ error: "emailId is required" });
    return;
  }

  const email = await prisma.email.findFirst({
    where: {
      id: emailId,
      userId: req.user.id,
    },
  });

  if (!email) {
    res.status(404).json({ error: "Email not found" });
    return;
  }

  const aiResult = await analyzeEmailWithAI({
    subject: email.subject,
    fromAddress: email.fromAddress,
    bodyText: email.bodyText,
    snippet: email.snippet,
  });

  const analysis = await prisma.emailAnalysis.upsert({
    where: {
      userId_emailId: {
        userId: req.user.id,
        emailId: email.id,
      },
    },
    update: {
      summary: aiResult.summary,
      priorityScore: aiResult.priorityScore,
      priorityLabel: aiResult.priorityLabel,
      rationale: aiResult.rationale,
    },
    create: {
      userId: req.user.id,
      emailId: email.id,
      summary: aiResult.summary,
      priorityScore: aiResult.priorityScore,
      priorityLabel: aiResult.priorityLabel,
      rationale: aiResult.rationale,
    },
  });

  res.json({
    email: mapEmailForApi(email, analysis),
  });
}
