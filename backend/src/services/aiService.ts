import OpenAI from 'openai';
import { config } from '../config';

const openai = new OpenAI({ apiKey: config.openai.apiKey });

export interface EmailAnalysis {
  summary: string;
  priority: 'URGENT' | 'HIGH' | 'NORMAL' | 'LOW';
  category: string;
  actionItems: string[];
  sentiment: string;
  keywords: string[];
}

const SYSTEM_PROMPT = `You are an intelligent email assistant. Analyze emails and return structured JSON.

Your analysis should include:
- summary: A concise 1-3 sentence summary of the email
- priority: One of URGENT, HIGH, NORMAL, or LOW based on urgency and importance
  * URGENT: Requires immediate attention (deadlines today, critical issues, security alerts)
  * HIGH: Should be addressed soon (deadlines this week, important business matters)
  * NORMAL: Standard communication requiring a response
  * LOW: Newsletters, FYI emails, promotional content
- category: One of Work, Personal, Finance, Shopping, Newsletter, Social, Travel, Health, Security, Other
- actionItems: Array of specific actions the recipient should take (empty array if none)
- sentiment: One of Positive, Neutral, Negative, Urgent
- keywords: Array of 3-5 key topics or entities in the email

Respond ONLY with valid JSON matching this exact structure.`;

export async function analyzeEmail(
  subject: string,
  fromEmail: string,
  fromName: string,
  bodyText: string,
  snippet: string
): Promise<EmailAnalysis> {
  const emailContent = `
Subject: ${subject}
From: ${fromName} <${fromEmail}>
Content: ${(bodyText || snippet).substring(0, 3000)}
`.trim();

  try {
    const response = await openai.chat.completions.create({
      model: config.openai.model,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: emailContent },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.3,
      max_tokens: 500,
    });

    const content = response.choices[0]?.message?.content || '{}';
    const parsed = JSON.parse(content);

    return {
      summary: parsed.summary || 'No summary available.',
      priority: ['URGENT', 'HIGH', 'NORMAL', 'LOW'].includes(parsed.priority)
        ? parsed.priority
        : 'NORMAL',
      category: parsed.category || 'Other',
      actionItems: Array.isArray(parsed.actionItems) ? parsed.actionItems : [],
      sentiment: parsed.sentiment || 'Neutral',
      keywords: Array.isArray(parsed.keywords) ? parsed.keywords.slice(0, 5) : [],
    };
  } catch (error) {
    console.error('OpenAI analysis error:', error);
    return {
      summary: 'Unable to generate summary.',
      priority: 'NORMAL',
      category: 'Other',
      actionItems: [],
      sentiment: 'Neutral',
      keywords: [],
    };
  }
}

export async function batchAnalyzeEmails(
  emails: Array<{
    id: string;
    subject: string;
    fromEmail: string;
    fromName: string;
    bodyText: string;
    snippet: string;
  }>
): Promise<Map<string, EmailAnalysis>> {
  const results = new Map<string, EmailAnalysis>();

  // Process in parallel with concurrency limit of 5
  const concurrency = 5;
  for (let i = 0; i < emails.length; i += concurrency) {
    const batch = emails.slice(i, i + concurrency);
    const batchResults = await Promise.all(
      batch.map(async (email) => {
        const analysis = await analyzeEmail(
          email.subject,
          email.fromEmail,
          email.fromName,
          email.bodyText,
          email.snippet
        );
        return { id: email.id, analysis };
      })
    );
    batchResults.forEach(({ id, analysis }) => results.set(id, analysis));
  }

  return results;
}
