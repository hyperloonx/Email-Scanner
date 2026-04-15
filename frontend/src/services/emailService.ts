import api from './api';
import type { User, Email, EmailsResponse, DashboardStats, Plan } from '../types';

// Auth
export const authApi = {
  getLoginUrl: () => api.get<{ url: string }>('/auth/google').then((r) => r.data),
  getMe: () => api.get<User>('/auth/me').then((r) => r.data),
  logout: () => api.post('/auth/logout').then((r) => r.data),
};

// Emails
export const emailsApi = {
  getEmails: (params?: {
    page?: number;
    limit?: number;
    priority?: string;
    category?: string;
    search?: string;
    unread?: boolean;
  }) => api.get<EmailsResponse>('/emails', { params }).then((r) => r.data),

  getEmail: (id: string) => api.get<Email>(`/emails/${id}`).then((r) => r.data),

  triggerScan: () =>
    api.post<{ success: boolean; jobId: string; emailsFound: number; emailsProcessed: number }>(
      '/emails/scan'
    ).then((r) => r.data),

  analyzeEmail: (id: string) => api.post<Email>(`/emails/${id}/analyze`).then((r) => r.data),

  getStats: () => api.get<DashboardStats>('/emails/stats').then((r) => r.data),

  getPriorityInbox: () => api.get<Email[]>('/emails/priority').then((r) => r.data),
};

// Payments
export const paymentsApi = {
  getPlans: () => api.get<{ plans: Plan[] }>('/payments/plans').then((r) => r.data),

  getSubscription: () =>
    api
      .get<{
        subscriptionStatus: string;
        subscriptionPlan: string | null;
        subscriptionEnd: string | null;
      }>('/payments/subscription')
      .then((r) => r.data),

  createCheckout: (priceId: string) =>
    api.post<{ url: string }>('/payments/checkout', { priceId }).then((r) => r.data),

  createPortal: () => api.post<{ url: string }>('/payments/portal').then((r) => r.data),
};

// Settings
export const settingsApi = {
  getSettings: () =>
    api
      .get<{
        scanFrequency: number;
        maxEmailsPerScan: number;
        autoSummarize: boolean;
        priorityEnabled: boolean;
        notificationsEnabled: boolean;
      }>('/settings')
      .then((r) => r.data),

  updateSettings: (data: {
    scanFrequency?: number;
    maxEmailsPerScan?: number;
    autoSummarize?: boolean;
    priorityEnabled?: boolean;
    notificationsEnabled?: boolean;
  }) => api.put('/settings', data).then((r) => r.data),
};
