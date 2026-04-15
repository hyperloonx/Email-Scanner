import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { Mail, Inbox, Zap, Clock, RefreshCw, TrendingUp } from 'lucide-react';
import { useDashboardStats, useScanEmails, useCurrentUser } from '../../hooks/useApi';
import { LoadingSpinner } from '../ui/LoadingSpinner';
import { format } from 'date-fns';

const PRIORITY_COLORS: Record<string, string> = {
  URGENT: '#ef4444',
  HIGH: '#f97316',
  NORMAL: '#3b82f6',
  LOW: '#9ca3af',
};

const CATEGORY_COLORS = ['#6366f1', '#8b5cf6', '#a78bfa', '#c4b5fd', '#ddd6fe', '#818cf8'];

export const DashboardOverview: React.FC = () => {
  const { data: stats, isLoading } = useDashboardStats();
  const { data: user } = useCurrentUser();
  const scan = useScanEmails();

  if (isLoading) return <LoadingSpinner text="Loading dashboard..." />;

  const statCards = [
    {
      label: 'Total Emails',
      value: stats?.totalEmails ?? 0,
      icon: Mail,
      color: 'text-blue-600 bg-blue-50',
    },
    {
      label: 'Unread',
      value: stats?.unreadEmails ?? 0,
      icon: Inbox,
      color: 'text-purple-600 bg-purple-50',
    },
    {
      label: 'Urgent / High',
      value:
        (stats?.priorityBreakdown.find((p) => p.priority === 'URGENT')?.count ?? 0) +
        (stats?.priorityBreakdown.find((p) => p.priority === 'HIGH')?.count ?? 0),
      icon: Zap,
      color: 'text-orange-600 bg-orange-50',
    },
    {
      label: 'Last Scan',
      value: stats?.recentScans[0]?.completedAt
        ? format(new Date(stats.recentScans[0].completedAt), 'h:mm a')
        : 'Never',
      icon: Clock,
      color: 'text-green-600 bg-green-50',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Welcome back, {user?.name?.split(' ')[0] || 'there'}! 👋
          </h1>
          <p className="text-gray-500 mt-1">Here's what's happening with your emails.</p>
        </div>
        <button
          onClick={() => scan.mutate()}
          disabled={scan.isPending}
          className="btn-primary flex items-center gap-2"
        >
          <RefreshCw className={`h-4 w-4 ${scan.isPending ? 'animate-spin' : ''}`} />
          {scan.isPending ? 'Scanning...' : 'Scan Now'}
        </button>
      </div>

      {/* Scan result notification */}
      {scan.isSuccess && scan.data && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-sm text-green-800">
          ✅ Scan complete! Found {scan.data.emailsFound} emails, processed{' '}
          {scan.data.emailsProcessed} new ones.
        </div>
      )}

      {scan.isError && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-sm text-red-700">
          ❌ Scan failed. Please try again.
        </div>
      )}

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="card">
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-lg ${color}`}>
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{value}</p>
                <p className="text-sm text-gray-500">{label}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Priority breakdown */}
        <div className="card">
          <h2 className="text-base font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-brand-600" /> Priority Breakdown
          </h2>
          {stats?.priorityBreakdown && stats.priorityBreakdown.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={stats.priorityBreakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                <XAxis dataKey="priority" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {stats.priorityBreakdown.map((entry) => (
                    <Cell
                      key={entry.priority}
                      fill={PRIORITY_COLORS[entry.priority] || '#6366f1'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex items-center justify-center text-gray-400 text-sm">
              No data yet. Run a scan to see results.
            </div>
          )}
        </div>

        {/* Category breakdown */}
        <div className="card">
          <h2 className="text-base font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Mail className="h-4 w-4 text-brand-600" /> Email Categories
          </h2>
          {stats?.categoryBreakdown && stats.categoryBreakdown.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={stats.categoryBreakdown}
                  dataKey="count"
                  nameKey="category"
                  cx="50%"
                  cy="50%"
                  outerRadius={70}
                  label={({ category, percent }) =>
                    `${category} ${(percent * 100).toFixed(0)}%`
                  }
                  labelLine={false}
                >
                  {stats.categoryBreakdown.map((entry, i) => (
                    <Cell key={entry.category || i} fill={CATEGORY_COLORS[i % CATEGORY_COLORS.length]} />
                  ))}
                </Pie>
                <Legend />
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex items-center justify-center text-gray-400 text-sm">
              No categories yet. Emails will be categorized after scanning.
            </div>
          )}
        </div>
      </div>

      {/* Recent scans */}
      {stats?.recentScans && stats.recentScans.length > 0 && (
        <div className="card">
          <h2 className="text-base font-semibold text-gray-900 mb-4">Recent Scans</h2>
          <div className="space-y-2">
            {stats.recentScans.map((scan) => (
              <div
                key={scan.id}
                className="flex items-center justify-between text-sm py-2 border-b border-gray-50 last:border-0"
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      scan.status === 'COMPLETED'
                        ? 'bg-green-500'
                        : scan.status === 'FAILED'
                        ? 'bg-red-500'
                        : 'bg-yellow-500'
                    }`}
                  />
                  <span className="text-gray-700 capitalize">{scan.status.toLowerCase()}</span>
                </div>
                <span className="text-gray-500">
                  {scan.emailsFound} found, {scan.emailsProcessed} new
                </span>
                <span className="text-gray-400">
                  {scan.completedAt
                    ? format(new Date(scan.completedAt), 'MMM d, h:mm a')
                    : 'In progress'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
