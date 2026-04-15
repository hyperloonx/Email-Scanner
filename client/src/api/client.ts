import { apiRequest } from "./http";
import type {
  EmailRecord,
  EmailsResponse,
  SubscriptionResponse,
  SyncEmailsResponse,
  UserSession,
} from "../types/api";

export function loginWithGoogle() {
  window.location.href = "/api/auth/google";
}

export function getCurrentUser() {
  return apiRequest<UserSession>("/api/auth/me");
}

export function loginAsDemoUser() {
  return apiRequest<{ ok: boolean; user: { id: string; email: string; name: string | null } }>(
    "/api/auth/demo",
    {
      method: "POST",
    }
  );
}

export function logout() {
  return apiRequest<void>("/api/auth/logout", {
    method: "POST",
  });
}

export function syncEmails(payload: { limit: number; forceReanalyze: boolean }) {
  return apiRequest<SyncEmailsResponse>("/api/emails/sync", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getInbox(priority?: "HIGH" | "MEDIUM" | "LOW") {
  const params = new URLSearchParams();
  params.set("limit", "100");
  if (priority) {
    params.set("priority", priority);
  }
  return apiRequest<EmailsResponse>(`/api/emails?${params.toString()}`);
}

export function getPriorityInbox() {
  const params = new URLSearchParams();
  params.set("limit", "100");
  return apiRequest<EmailsResponse>(`/api/emails/priority?${params.toString()}`);
}

export function analyzeEmail(emailId: string) {
  return apiRequest<{ email: EmailRecord }>(
    `/api/emails/${emailId}/analyze`,
    {
      method: "POST",
    }
  );
}

export function createCheckoutSession() {
  return apiRequest<{ checkoutUrl: string; sessionId: string }>("/api/billing/checkout", {
    method: "POST",
  });
}

export function createBillingPortalSession() {
  return apiRequest<{ portalUrl: string }>("/api/billing/portal", {
    method: "POST",
  });
}

export function getSubscription() {
  return apiRequest<SubscriptionResponse>("/api/billing/subscription");
}
