export interface User {
  id: string;
  email: string;
  name: string | null;
  picture: string | null;
  subscriptionStatus: 'FREE' | 'PRO' | 'CANCELLED' | 'PAST_DUE';
  subscriptionPlan: string | null;
  subscriptionEnd: string | null;
  scanFrequency: number;
  maxEmailsPerScan: number;
  autoSummarize: boolean;
  priorityEnabled: boolean;
  notificationsEnabled: boolean;
  createdAt: string;
}

export type Priority = 'URGENT' | 'HIGH' | 'NORMAL' | 'LOW';

export interface Email {
  id: string;
  gmailMessageId: string;
  subject: string;
  fromEmail: string;
  fromName: string | null;
  toEmail?: string;
  snippet: string | null;
  bodyText?: string | null;
  bodyHtml?: string | null;
  labels: string[];
  hasAttachments: boolean;
  isRead: boolean;
  isStarred: boolean;
  receivedAt: string;
  aiSummary: string | null;
  aiPriority: Priority;
  aiCategory: string | null;
  aiActionItems: string[];
  aiSentiment: string | null;
  aiKeywords: string[];
  analyzedAt: string | null;
}

export interface EmailsResponse {
  emails: Email[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface DashboardStats {
  totalEmails: number;
  unreadEmails: number;
  priorityBreakdown: Array<{ priority: Priority; count: number }>;
  categoryBreakdown: Array<{ category: string; count: number }>;
  recentScans: Array<{
    id: string;
    status: string;
    emailsFound: number;
    emailsProcessed: number;
    startedAt: string | null;
    completedAt: string | null;
  }>;
}

export interface Plan {
  id: string;
  name: string;
  price: number;
  interval: string | null;
  priceId?: string;
  features: string[];
}
