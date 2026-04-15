import { google } from "googleapis";
import type { gmail_v1 } from "googleapis";
import { createOAuthClient } from "./googleOAuth.js";
import { decodeBase64Url, extractEmailAddress, stripHtml } from "../utils/email.js";

export type GmailNormalizedMessage = {
  messageId: string;
  threadId?: string;
  fromAddress: string;
  toAddress: string;
  subject: string;
  snippet: string;
  bodyText: string;
  receivedAt: Date;
};

type GoogleTokenBundle = {
  accessToken: string;
  refreshToken?: string;
};

export type GmailSyncResult = {
  messages: GmailNormalizedMessage[];
  refreshedAccessToken?: string;
  refreshedTokenExpiry?: Date;
};

function getHeaderValue(headers: gmail_v1.Schema$MessagePartHeader[] | undefined, name: string): string {
  return (
    headers?.find((header) => header.name?.toLowerCase() === name.toLowerCase())?.value?.trim() ?? ""
  );
}

function extractTextPart(part: gmail_v1.Schema$MessagePart | undefined): string {
  if (!part) {
    return "";
  }

  if (part.mimeType?.startsWith("text/plain") && part.body?.data) {
    return decodeBase64Url(part.body.data);
  }

  if (part.mimeType?.startsWith("text/html") && part.body?.data) {
    return stripHtml(decodeBase64Url(part.body.data));
  }

  if (part.parts?.length) {
    for (const child of part.parts) {
      const extracted = extractTextPart(child);
      if (extracted) {
        return extracted;
      }
    }
  }

  return "";
}

function normalizeMessage(message: gmail_v1.Schema$Message): GmailNormalizedMessage | null {
  if (!message.id || !message.payload) {
    return null;
  }

  const headers = message.payload.headers ?? [];
  const dateHeader = getHeaderValue(headers, "date");
  const receivedAt = dateHeader ? new Date(dateHeader) : new Date();

  const normalized: GmailNormalizedMessage = {
    messageId: message.id,
    threadId: message.threadId ?? undefined,
    fromAddress: extractEmailAddress(getHeaderValue(headers, "from")),
    toAddress: extractEmailAddress(getHeaderValue(headers, "to")),
    subject: getHeaderValue(headers, "subject"),
    snippet: message.snippet ?? "",
    bodyText: extractTextPart(message.payload),
    receivedAt: Number.isNaN(receivedAt.getTime()) ? new Date() : receivedAt,
  };

  if (!normalized.bodyText) {
    normalized.bodyText = normalized.snippet;
  }

  return normalized;
}

export async function fetchRecentGmailMessages(
  tokens: GoogleTokenBundle,
  maxResults = 25
): Promise<GmailSyncResult> {
  const oauth2Client = createOAuthClient();
  let refreshedAccessToken: string | undefined;
  let refreshedTokenExpiry: Date | undefined;

  oauth2Client.on("tokens", (newTokens) => {
    if (newTokens.access_token) {
      refreshedAccessToken = newTokens.access_token;
    }
    if (typeof newTokens.expiry_date === "number") {
      refreshedTokenExpiry = new Date(newTokens.expiry_date);
    }
  });

  oauth2Client.setCredentials({
    access_token: tokens.accessToken,
    refresh_token: tokens.refreshToken,
  });

  const gmail = google.gmail({ version: "v1", auth: oauth2Client });
  const listResponse = await gmail.users.messages.list({
    userId: "me",
    maxResults,
    q: "in:inbox -category:promotions",
  });

  const messageRefs = listResponse.data.messages ?? [];
  if (!messageRefs.length) {
    return {
      messages: [],
      refreshedAccessToken,
      refreshedTokenExpiry,
    };
  }

  const fullMessages = await Promise.all(
    messageRefs
      .filter((ref): ref is { id: string } => Boolean(ref.id))
      .map(async (ref) => {
        const message = await gmail.users.messages.get({
          userId: "me",
          id: ref.id,
          format: "full",
        });
        return message.data;
      })
  );

  const messages = fullMessages
    .map(normalizeMessage)
    .filter((message): message is GmailNormalizedMessage => Boolean(message));

  return {
    messages,
    refreshedAccessToken,
    refreshedTokenExpiry,
  };
}
