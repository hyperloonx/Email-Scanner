import React, { useState } from 'react';
import { Search, Filter, RefreshCw } from 'lucide-react';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { EmailCard } from '../components/email/EmailCard';
import { EmailDetail } from '../components/email/EmailDetail';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { useEmails, useScanEmails } from '../hooks/useApi';

const PRIORITIES = ['', 'URGENT', 'HIGH', 'NORMAL', 'LOW'];
const CATEGORIES = [
  '',
  'Work',
  'Personal',
  'Finance',
  'Shopping',
  'Newsletter',
  'Social',
  'Travel',
  'Health',
  'Security',
  'Other',
];

export const InboxPage: React.FC = () => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [priority, setPriority] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const scan = useScanEmails();

  const { data, isLoading } = useEmails({
    page,
    limit: 25,
    search: search || undefined,
    priority: priority || undefined,
    category: category || undefined,
  });

  return (
    <DashboardLayout>
      {selectedId ? (
        <EmailDetail emailId={selectedId} onBack={() => setSelectedId(null)} />
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold text-gray-900">Inbox</h1>
            <button
              onClick={() => scan.mutate()}
              disabled={scan.isPending}
              className="btn-primary flex items-center gap-2 text-sm"
            >
              <RefreshCw className={`h-4 w-4 ${scan.isPending ? 'animate-spin' : ''}`} />
              {scan.isPending ? 'Scanning...' : 'Scan'}
            </button>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search emails..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                className="w-full pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-gray-400" />
              <select
                value={priority}
                onChange={(e) => { setPriority(e.target.value); setPage(1); }}
                className="text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="">All Priorities</option>
                {PRIORITIES.filter(Boolean).map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
              <select
                value={category}
                onChange={(e) => { setCategory(e.target.value); setPage(1); }}
                className="text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="">All Categories</option>
                {CATEGORIES.filter(Boolean).map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Email list */}
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            {isLoading ? (
              <LoadingSpinner text="Loading emails..." />
            ) : !data?.emails.length ? (
              <div className="text-center py-16 text-gray-400">
                <p className="text-lg font-medium mb-2">No emails found</p>
                <p className="text-sm">Try scanning your inbox or adjusting your filters.</p>
              </div>
            ) : (
              data.emails.map((email) => (
                <EmailCard
                  key={email.id}
                  email={email}
                  onClick={() => setSelectedId(email.id)}
                  selected={selectedId === email.id}
                />
              ))
            )}
          </div>

          {/* Pagination */}
          {data && data.pagination.pages > 1 && (
            <div className="flex items-center justify-between text-sm text-gray-500">
              <span>
                Showing {(page - 1) * 25 + 1}–{Math.min(page * 25, data.pagination.total)} of{' '}
                {data.pagination.total}
              </span>
              <div className="flex gap-2">
                <button
                  disabled={page === 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="btn-secondary py-1.5 disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  disabled={page >= data.pagination.pages}
                  onClick={() => setPage((p) => p + 1)}
                  className="btn-secondary py-1.5 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </DashboardLayout>
  );
};
