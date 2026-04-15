export type PriorityLabel = "HIGH" | "MEDIUM" | "LOW";

export type SubscriptionStatus =
  | "ACTIVE"
  | "TRIALING"
  | "PAST_DUE"
  | "CANCELED"
  | "INACTIVE";

export type UserSession = {
  user: {
    id: string;
    email: string;
    name: string | null;
    avatarUrl: string | null;
  };
  subscription: {
    status: SubscriptionStatus;
    currentPeriodEnd: string | null;
    priceId: string | null;
  };
};

export type EmailAnalysis = {
  summary: string;
  priorityScore: number;
  priorityLabel: PriorityLabel;
  rationale: string;
};

export type EmailRecord = {
  id: string;
  subject: string;
  fromAddress: string;
  toAddress: string;
  snippet: string;
  bodyText: string;
  receivedAt: string;
  analysis: EmailAnalysis | null;
};

export type EmailsResponse = {
  count: number;
  emails: EmailRecord[];
};

export type SyncEmailsResponse = {
  syncedCount: number;
  emails: EmailRecord[];
};

export type SubscriptionResponse = {
  subscription: {
    status: SubscriptionStatus;
    currentPeriodEnd: string | null;
    priceId: string | null;
    stripeCustomerId: string | null;
    stripeSubscriptionId: string | null;
  };
};
