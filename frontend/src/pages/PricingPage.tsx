import React from 'react';
import { Check, Zap, CreditCard } from 'lucide-react';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { usePlans, useCreateCheckout, useCreatePortal, useCurrentUser } from '../hooks/useApi';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import type { Plan } from '../types';

const PlanCard: React.FC<{
  plan: Plan;
  isCurrentPlan: boolean;
  onSelect: (priceId: string) => void;
  isLoading: boolean;
}> = ({ plan, isCurrentPlan, onSelect, isLoading }) => {
  const isPro = plan.id !== 'free';

  return (
    <div
      className={`card relative flex flex-col ${
        isPro ? 'border-brand-300 shadow-lg shadow-brand-100' : ''
      }`}
    >
      {isPro && (
        <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-brand-600 text-white text-xs font-semibold px-3 py-1 rounded-full">
          {plan.id === 'pro_yearly' ? '2 Months Free' : 'Most Popular'}
        </div>
      )}
      <div className="mb-6">
        <h3 className="text-xl font-bold text-gray-900 mb-1">{plan.name}</h3>
        <div className="flex items-end gap-1">
          <span className="text-4xl font-extrabold text-gray-900">${plan.price}</span>
          {plan.interval && (
            <span className="text-gray-400 mb-1">/{plan.interval}</span>
          )}
        </div>
      </div>

      <ul className="space-y-3 mb-8 flex-1">
        {plan.features.map((feature) => (
          <li key={feature} className="flex items-start gap-2 text-sm text-gray-600">
            <Check className={`h-4 w-4 flex-shrink-0 mt-0.5 ${isPro ? 'text-brand-600' : 'text-green-500'}`} />
            {feature}
          </li>
        ))}
      </ul>

      {isCurrentPlan ? (
        <div className="flex items-center justify-center gap-2 py-2.5 px-4 bg-green-50 text-green-700 text-sm font-medium rounded-lg border border-green-200">
          <Check className="h-4 w-4" /> Current Plan
        </div>
      ) : plan.priceId ? (
        <button
          onClick={() => onSelect(plan.priceId!)}
          disabled={isLoading}
          className="btn-primary w-full flex items-center justify-center gap-2"
        >
          <CreditCard className="h-4 w-4" />
          {isLoading ? 'Redirecting...' : `Upgrade to ${plan.name}`}
        </button>
      ) : (
        <div className="text-center text-sm text-gray-400 py-2">Free forever</div>
      )}
    </div>
  );
};

export const PricingPage: React.FC = () => {
  const { data: plansData, isLoading } = usePlans();
  const { data: user } = useCurrentUser();
  const createCheckout = useCreateCheckout();
  const createPortal = useCreatePortal();

  if (isLoading) return (
    <DashboardLayout>
      <LoadingSpinner text="Loading plans..." />
    </DashboardLayout>
  );

  const isPro = user?.subscriptionStatus === 'PRO';

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            {isPro ? 'Manage Subscription' : 'Upgrade Your Plan'}
          </h1>
          <p className="text-gray-500">
            {isPro
              ? 'You are on the Pro plan. Manage your billing below.'
              : 'Unlock unlimited scans and advanced AI features.'}
          </p>
        </div>

        {isPro && (
          <div className="card bg-brand-50 border-brand-200 text-center">
            <div className="flex items-center justify-center gap-2 mb-3">
              <Zap className="h-5 w-5 text-brand-600" />
              <span className="font-semibold text-brand-800">Active Pro Subscription</span>
            </div>
            <p className="text-sm text-gray-600 mb-4">
              Plan: {user?.subscriptionPlan || 'monthly'} ·{' '}
              {user?.subscriptionEnd
                ? `Renews ${new Date(user.subscriptionEnd).toLocaleDateString()}`
                : ''}
            </p>
            <button
              onClick={() => createPortal.mutate()}
              disabled={createPortal.isPending}
              className="btn-secondary inline-flex items-center gap-2"
            >
              <CreditCard className="h-4 w-4" />
              {createPortal.isPending ? 'Opening...' : 'Manage Billing Portal'}
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {plansData?.plans.map((plan) => {
            const isCurrentPlan =
              (plan.id === 'free' && !isPro) ||
              (isPro && plan.id === `pro_${user?.subscriptionPlan}`);

            return (
              <PlanCard
                key={plan.id}
                plan={plan}
                isCurrentPlan={isCurrentPlan}
                onSelect={(priceId) => createCheckout.mutate(priceId)}
                isLoading={createCheckout.isPending}
              />
            );
          })}
        </div>

        <div className="text-center text-sm text-gray-400 space-y-1">
          <p>All plans include secure Gmail OAuth · No password sharing</p>
          <p>Cancel anytime · Powered by Stripe</p>
        </div>
      </div>
    </DashboardLayout>
  );
};
