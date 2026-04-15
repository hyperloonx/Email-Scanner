import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { authApi, emailsApi, paymentsApi, settingsApi } from '../services/emailService';

export function useCurrentUser() {
  return useQuery({
    queryKey: ['me'],
    queryFn: authApi.getMe,
    retry: false,
    staleTime: 1000 * 60 * 5,
  });
}

export function useEmails(params?: Parameters<typeof emailsApi.getEmails>[0]) {
  return useQuery({
    queryKey: ['emails', params],
    queryFn: () => emailsApi.getEmails(params),
    staleTime: 1000 * 60 * 2,
  });
}

export function useEmail(id: string) {
  return useQuery({
    queryKey: ['email', id],
    queryFn: () => emailsApi.getEmail(id),
  });
}

export function useDashboardStats() {
  return useQuery({
    queryKey: ['stats'],
    queryFn: emailsApi.getStats,
    staleTime: 1000 * 60 * 1,
  });
}

export function usePriorityInbox() {
  return useQuery({
    queryKey: ['priority-inbox'],
    queryFn: emailsApi.getPriorityInbox,
    staleTime: 1000 * 60 * 2,
  });
}

export function useScanEmails() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: emailsApi.triggerScan,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['emails'] });
      qc.invalidateQueries({ queryKey: ['stats'] });
      qc.invalidateQueries({ queryKey: ['priority-inbox'] });
    },
  });
}

export function useAnalyzeEmail() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: emailsApi.analyzeEmail,
    onSuccess: (_, id) => {
      qc.invalidateQueries({ queryKey: ['email', id] });
      qc.invalidateQueries({ queryKey: ['emails'] });
    },
  });
}

export function usePlans() {
  return useQuery({
    queryKey: ['plans'],
    queryFn: paymentsApi.getPlans,
    staleTime: Infinity,
  });
}

export function useSubscription() {
  return useQuery({
    queryKey: ['subscription'],
    queryFn: paymentsApi.getSubscription,
  });
}

export function useCreateCheckout() {
  return useMutation({
    mutationFn: (priceId: string) => paymentsApi.createCheckout(priceId),
    onSuccess: (data) => {
      window.location.href = data.url;
    },
  });
}

export function useCreatePortal() {
  return useMutation({
    mutationFn: paymentsApi.createPortal,
    onSuccess: (data) => {
      window.location.href = data.url;
    },
  });
}

export function useSettings() {
  return useQuery({
    queryKey: ['settings'],
    queryFn: settingsApi.getSettings,
  });
}

export function useUpdateSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: settingsApi.updateSettings,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['settings'] });
      qc.invalidateQueries({ queryKey: ['me'] });
    },
  });
}

export function useLogout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: authApi.logout,
    onSuccess: () => {
      qc.clear();
      window.location.href = '/';
    },
  });
}
