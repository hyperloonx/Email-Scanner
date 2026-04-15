import React, { useState } from 'react';
import { Star, Zap } from 'lucide-react';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { EmailCard } from '../components/email/EmailCard';
import { EmailDetail } from '../components/email/EmailDetail';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { usePriorityInbox } from '../hooks/useApi';

export const PriorityPage: React.FC = () => {
  const { data: emails, isLoading } = usePriorityInbox();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const urgent = emails?.filter((e) => e.aiPriority === 'URGENT') ?? [];
  const high = emails?.filter((e) => e.aiPriority === 'HIGH') ?? [];

  return (
    <DashboardLayout>
      {selectedId ? (
        <EmailDetail emailId={selectedId} onBack={() => setSelectedId(null)} />
      ) : (
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-amber-50 rounded-xl flex items-center justify-center">
              <Star className="h-5 w-5 text-amber-500" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Priority Inbox</h1>
              <p className="text-sm text-gray-500">
                AI-identified urgent and high-priority emails
              </p>
            </div>
          </div>

          {isLoading ? (
            <LoadingSpinner text="Loading priority emails..." />
          ) : !emails?.length ? (
            <div className="card text-center py-16">
              <Zap className="h-12 w-12 text-gray-300 mx-auto mb-4" />
              <p className="text-lg font-medium text-gray-500 mb-2">No priority emails</p>
              <p className="text-sm text-gray-400">
                Scan your inbox and let AI identify what needs your attention.
              </p>
            </div>
          ) : (
            <>
              {urgent.length > 0 && (
                <div>
                  <h2 className="text-sm font-semibold text-red-600 uppercase tracking-wide mb-2 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-red-500" /> Urgent ({urgent.length})
                  </h2>
                  <div className="bg-white rounded-xl border border-red-100 overflow-hidden">
                    {urgent.map((email) => (
                      <EmailCard
                        key={email.id}
                        email={email}
                        onClick={() => setSelectedId(email.id)}
                        selected={selectedId === email.id}
                      />
                    ))}
                  </div>
                </div>
              )}

              {high.length > 0 && (
                <div>
                  <h2 className="text-sm font-semibold text-orange-600 uppercase tracking-wide mb-2 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-orange-500" /> High Priority ({high.length})
                  </h2>
                  <div className="bg-white rounded-xl border border-orange-100 overflow-hidden">
                    {high.map((email) => (
                      <EmailCard
                        key={email.id}
                        email={email}
                        onClick={() => setSelectedId(email.id)}
                        selected={selectedId === email.id}
                      />
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </DashboardLayout>
  );
};
