import { google } from 'googleapis';
import { createOAuthClient } from './googleAuth';
import { prisma } from '../config/database';

interface GmailMessage {
  id: string;
  threadId: string;
  subject: string;
  fromEmail: string;
  fromName: string;
  toEmail: string;
  snippet: string;
  bodyText: string;
  bodyHtml: string;
  labels: string[];
  hasAttachments: boolean;
  isRead: boolean;
  isStarred: boolean;
  receivedAt: Date;
}

function parseEmailAddress(header: string): { email: string; name: string } {
  const match = header.match(/^(.*?)\s*<(.+?)>$/);
  if (match) {
    return { name: match[1].replace(/"/g, '').trim(), email: match[2].trim() };
  }
  return { name: '', email: header.trim() };
}

function decodeBase64(data: string): string {
  try {
    return Buffer.from(data.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf-8');
  } catch {
    return '';
  }
}

function extractBody(payload: any): { text: string; html: string } {
  let text = '';
  let html = '';

  if (!payload) return { text, html };

  if (payload.mimeType === 'text/plain' && payload.body?.data) {
    text = decodeBase64(payload.body.data);
  } else if (payload.mimeType === 'text/html' && payload.body?.data) {
    html = decodeBase64(payload.body.data);
  } else if (payload.parts) {
    for (const part of payload.parts) {
      const extracted = extractBody(part);
      if (extracted.text) text += extracted.text;
      if (extracted.html) html += extracted.html;
    }
  }

  return { text, html };
}

export async function fetchEmails(userId: string, maxResults = 50): Promise<GmailMessage[]> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user?.accessToken) throw new Error('No access token found for user');

  const oauth2Client = createOAuthClient();
  oauth2Client.setCredentials({
    access_token: user.accessToken,
    refresh_token: user.refreshToken ?? undefined,
    expiry_date: user.tokenExpiry ? user.tokenExpiry.getTime() : undefined,
  });

  // Auto-refresh tokens
  oauth2Client.on('tokens', async (tokens) => {
    await prisma.user.update({
      where: { id: userId },
      data: {
        accessToken: tokens.access_token ?? user.accessToken,
        refreshToken: tokens.refresh_token ?? user.refreshToken,
        tokenExpiry: tokens.expiry_date ? new Date(tokens.expiry_date) : user.tokenExpiry,
      },
    });
  });

  const gmail = google.gmail({ version: 'v1', auth: oauth2Client });

  // Fetch message list
  const listResponse = await gmail.users.messages.list({
    userId: 'me',
    maxResults,
    q: 'in:inbox',
  });

  const messageIds = listResponse.data.messages || [];
  const messages: GmailMessage[] = [];

  // Fetch each message in parallel (batches of 10)
  const batchSize = 10;
  for (let i = 0; i < messageIds.length; i += batchSize) {
    const batch = messageIds.slice(i, i + batchSize);
    const batchResults = await Promise.all(
      batch.map(async (msg) => {
        const detail = await gmail.users.messages.get({
          userId: 'me',
          id: msg.id!,
          format: 'full',
        });

        const headers = detail.data.payload?.headers || [];
        const getHeader = (name: string) =>
          headers.find((h) => h.name?.toLowerCase() === name.toLowerCase())?.value || '';

        const from = parseEmailAddress(getHeader('From'));
        const { text, html } = extractBody(detail.data.payload);

        const labelIds = detail.data.labelIds || [];

        return {
          id: detail.data.id!,
          threadId: detail.data.threadId || '',
          subject: getHeader('Subject') || '(no subject)',
          fromEmail: from.email,
          fromName: from.name,
          toEmail: getHeader('To'),
          snippet: detail.data.snippet || '',
          bodyText: text,
          bodyHtml: html,
          labels: labelIds,
          hasAttachments: (detail.data.payload?.parts || []).some(
            (p) => p.filename && p.filename.length > 0
          ),
          isRead: !labelIds.includes('UNREAD'),
          isStarred: labelIds.includes('STARRED'),
          receivedAt: new Date(parseInt(detail.data.internalDate || '0', 10)),
        } as GmailMessage;
      })
    );
    messages.push(...batchResults);
  }

  return messages;
}
