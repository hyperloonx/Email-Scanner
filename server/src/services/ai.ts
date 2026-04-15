import { PriorityLabel } from "@prisma/client";
import OpenAI from "openai";
import { env } from "../config/env.js";

type AIAnalysisResult = {
  summary: string;
  priorityScore: number;
  priorityLabel: PriorityLabel;
  rationale: string;
};

const openaiClient = env.OPENAI_API_KEY ? new OpenAI({ apiKey: env.OPENAI_API_KEY }) : null;

function heuristicSummary(content: string): string {
  if (!content.trim()) {
    return "No body content available for this email.";
  }
  const sentenceSplit = content.split(/(?<=[.!?])\s+/).filter(Boolean);
  return sentenceSplit.slice(0, 2).join(" ").slice(0, 320);
}

function heuristicPriority(content: string, subject: string): Pick<AIAnalysisResult, "priorityScore" | "priorityLabel" | "rationale"> {
  const text = `${subject} ${content}`.toLowerCase();
  let score = 45;

  const urgentSignals = ["urgent", "asap", "action required", "deadline", "payment failed", "security alert"];
  const mediumSignals = ["follow up", "meeting", "proposal", "invoice", "customer"];
  const lowSignals = ["newsletter", "promotion", "digest", "social", "unsubscribe"];

  if (urgentSignals.some((signal) => text.includes(signal))) {
    score += 40;
  } else if (mediumSignals.some((signal) => text.includes(signal))) {
    score += 20;
  }

  if (lowSignals.some((signal) => text.includes(signal))) {
    score -= 25;
  }

  score = Math.max(1, Math.min(100, score));

  let priorityLabel: PriorityLabel = PriorityLabel.MEDIUM;
  if (score >= 75) {
    priorityLabel = PriorityLabel.HIGH;
  } else if (score <= 35) {
    priorityLabel = PriorityLabel.LOW;
  }

  return {
    priorityScore: score,
    priorityLabel,
    rationale:
      priorityLabel === PriorityLabel.HIGH
        ? "Contains urgency or critical business keywords."
        : priorityLabel === PriorityLabel.LOW
          ? "Appears informational or promotional with low actionability."
          : "Contains moderate relevance signals and likely needs attention soon.",
  };
}

function clampPriority(value: number): number {
  return Math.max(1, Math.min(100, Math.round(value)));
}

function toPriorityLabel(score: number): PriorityLabel {
  if (score >= 75) {
    return PriorityLabel.HIGH;
  }
  if (score <= 35) {
    return PriorityLabel.LOW;
  }
  return PriorityLabel.MEDIUM;
}

export async function analyzeEmailWithAI(input: {
  subject: string;
  fromAddress: string;
  bodyText: string;
  snippet?: string;
}): Promise<AIAnalysisResult> {
  const content = input.bodyText || input.snippet || "";

  if (!openaiClient) {
    const fallbackSummary = heuristicSummary(content);
    const priority = heuristicPriority(content, input.subject);
    return {
      summary: fallbackSummary,
      priorityScore: priority.priorityScore,
      priorityLabel: priority.priorityLabel,
      rationale: priority.rationale,
    };
  }

  try {
    const response = await openaiClient.responses.create({
      model: env.OPENAI_MODEL,
      input: [
        {
          role: "system",
          content:
            "You are an assistant that classifies and summarizes emails for a founder. Return strict JSON with fields: summary (string <= 280 chars), priorityScore (1-100 integer), rationale (string <= 220 chars).",
        },
        {
          role: "user",
          content: `From: ${input.fromAddress}\nSubject: ${input.subject}\nBody:\n${content}`,
        },
      ],
      temperature: 0.2,
    });

    const rawOutput = response.output_text ?? "{}";
    const parsed = JSON.parse(rawOutput) as {
      summary?: string;
      priorityScore?: number;
      rationale?: string;
    };

    const summary = parsed.summary?.trim() || heuristicSummary(content);
    const priorityScore = clampPriority(parsed.priorityScore ?? heuristicPriority(content, input.subject).priorityScore);
    const rationale = parsed.rationale?.trim() || heuristicPriority(content, input.subject).rationale;
    const priorityLabel = toPriorityLabel(priorityScore);

    return {
      summary,
      priorityScore,
      priorityLabel,
      rationale,
    };
  } catch (error) {
    const fallbackSummary = heuristicSummary(content);
    const priority = heuristicPriority(content, input.subject);
    return {
      summary: fallbackSummary,
      priorityScore: priority.priorityScore,
      priorityLabel: priority.priorityLabel,
      rationale: "AI provider unavailable; used deterministic fallback scoring.",
    };
  }
}
