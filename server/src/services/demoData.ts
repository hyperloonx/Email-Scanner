import { PriorityLabel } from "@prisma/client";
import { prisma } from "../config/prisma.js";

export async function seedDemoUserAndInbox() {
  const user = await prisma.user.upsert({
    where: { email: "demo-founder@example.com" },
    update: {
      name: "Demo Founder",
      accessToken: "demo-access-token",
      refreshToken: "demo-refresh-token",
    },
    create: {
      email: "demo-founder@example.com",
      googleId: "demo-google-user",
      name: "Demo Founder",
      accessToken: "demo-access-token",
      refreshToken: "demo-refresh-token",
    },
  });

  const demoEmails = [
    {
      gmailMessageId: "demo-msg-1",
      threadId: "demo-thr-1",
      fromAddress: "investor@fund.com",
      toAddress: user.email,
      subject: "Urgent: board meeting moved to tomorrow",
      snippet: "Need your confirmation ASAP",
      bodyText:
        "Hi, this is urgent. We moved the board meeting to tomorrow morning. Please confirm and send updated deck tonight.",
      receivedAt: new Date("2026-04-15T07:30:00.000Z"),
      analysis: {
        summary:
          "Board meeting moved to tomorrow morning, and they need immediate confirmation and deck updates tonight.",
        priorityScore: 94,
        priorityLabel: PriorityLabel.HIGH,
        rationale: "Urgent executive request with immediate deadline.",
      },
    },
    {
      gmailMessageId: "demo-msg-2",
      threadId: "demo-thr-2",
      fromAddress: "newsletter@tools.io",
      toAddress: user.email,
      subject: "Weekly SaaS growth newsletter",
      snippet: "This week in SaaS growth...",
      bodyText: "This is your weekly newsletter with marketing trends and no required action.",
      receivedAt: new Date("2026-04-15T06:00:00.000Z"),
      analysis: {
        summary: "Weekly informational SaaS newsletter without direct action required.",
        priorityScore: 18,
        priorityLabel: PriorityLabel.LOW,
        rationale: "Promotional/informational content and low actionability.",
      },
    },
    {
      gmailMessageId: "demo-msg-3",
      threadId: "demo-thr-3",
      fromAddress: "customer@acme.com",
      toAddress: user.email,
      subject: "Payment failed for enterprise plan",
      snippet: "Our payment failed and service paused",
      bodyText: "Our payment failed and your service is paused. Please help us resolve this today.",
      receivedAt: new Date("2026-04-15T07:10:00.000Z"),
      analysis: {
        summary:
          "Enterprise customer payment failed and service is paused, requiring same-day support to recover revenue.",
        priorityScore: 89,
        priorityLabel: PriorityLabel.HIGH,
        rationale: "Revenue-impacting customer issue with same-day urgency.",
      },
    },
  ] as const;

  for (const item of demoEmails) {
    const email = await prisma.email.upsert({
      where: {
        userId_gmailMessageId: {
          userId: user.id,
          gmailMessageId: item.gmailMessageId,
        },
      },
      update: {
        threadId: item.threadId,
        fromAddress: item.fromAddress,
        toAddress: item.toAddress,
        subject: item.subject,
        snippet: item.snippet,
        bodyText: item.bodyText,
        receivedAt: item.receivedAt,
      },
      create: {
        userId: user.id,
        gmailMessageId: item.gmailMessageId,
        threadId: item.threadId,
        fromAddress: item.fromAddress,
        toAddress: item.toAddress,
        subject: item.subject,
        snippet: item.snippet,
        bodyText: item.bodyText,
        receivedAt: item.receivedAt,
      },
    });

    await prisma.emailAnalysis.upsert({
      where: {
        userId_emailId: {
          userId: user.id,
          emailId: email.id,
        },
      },
      update: {
        summary: item.analysis.summary,
        priorityScore: item.analysis.priorityScore,
        priorityLabel: item.analysis.priorityLabel,
        rationale: item.analysis.rationale,
      },
      create: {
        userId: user.id,
        emailId: email.id,
        summary: item.analysis.summary,
        priorityScore: item.analysis.priorityScore,
        priorityLabel: item.analysis.priorityLabel,
        rationale: item.analysis.rationale,
      },
    });
  }

  return user;
}
