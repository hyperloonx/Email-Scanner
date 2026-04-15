import { prisma } from '../config/database';
import { fetchEmails } from './gmailService';
import { batchAnalyzeEmails } from './aiService';

export async function scanEmails(userId: string): Promise<{
  jobId: string;
  emailsFound: number;
  emailsProcessed: number;
}> {
  // Create scan job
  const job = await prisma.scanJob.create({
    data: { userId, status: 'RUNNING', startedAt: new Date() },
  });

  try {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    const maxEmails = user?.maxEmailsPerScan || 50;

    // Fetch emails from Gmail
    const gmailEmails = await fetchEmails(userId, maxEmails);

    // Filter out already-stored emails
    const existingIds = new Set(
      (
        await prisma.email.findMany({
          where: { userId, gmailMessageId: { in: gmailEmails.map((e) => e.id) } },
          select: { gmailMessageId: true },
        })
      ).map((e: { gmailMessageId: string }) => e.gmailMessageId)
    );

    const newEmails = gmailEmails.filter((e) => !existingIds.has(e.id));

    // Save new emails to database (without AI analysis first)
    await prisma.email.createMany({
      data: newEmails.map((e) => ({
        userId,
        gmailMessageId: e.id,
        threadId: e.threadId,
        subject: e.subject,
        fromEmail: e.fromEmail,
        fromName: e.fromName,
        toEmail: e.toEmail,
        snippet: e.snippet,
        bodyText: e.bodyText,
        bodyHtml: e.bodyHtml,
        labels: e.labels,
        hasAttachments: e.hasAttachments,
        isRead: e.isRead,
        isStarred: e.isStarred,
        receivedAt: e.receivedAt,
      })),
      skipDuplicates: true,
    });

    // Run AI analysis if enabled
    if (user?.autoSummarize || user?.priorityEnabled) {
      const emailsToAnalyze = newEmails.slice(0, 20); // Limit AI calls
      const analysisResults = await batchAnalyzeEmails(
        emailsToAnalyze.map((e) => ({
          id: e.id,
          subject: e.subject,
          fromEmail: e.fromEmail,
          fromName: e.fromName || '',
          bodyText: e.bodyText,
          snippet: e.snippet,
        }))
      );

      // Update emails with AI analysis
      await Promise.all(
        emailsToAnalyze.map(async (email) => {
          const analysis = analysisResults.get(email.id);
          if (!analysis) return;

          await prisma.email.update({
            where: { gmailMessageId: email.id },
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
        })
      );
    }

    // Update job as completed
    await prisma.scanJob.update({
      where: { id: job.id },
      data: {
        status: 'COMPLETED',
        emailsFound: gmailEmails.length,
        emailsProcessed: newEmails.length,
        completedAt: new Date(),
      },
    });

    return {
      jobId: job.id,
      emailsFound: gmailEmails.length,
      emailsProcessed: newEmails.length,
    };
  } catch (error) {
    await prisma.scanJob.update({
      where: { id: job.id },
      data: {
        status: 'FAILED',
        error: String(error),
        completedAt: new Date(),
      },
    });
    throw error;
  }
}
