import React, { useState, useEffect } from 'react';
import { Save, RefreshCw } from 'lucide-react';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { useSettings, useUpdateSettings } from '../hooks/useApi';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';

export const SettingsPage: React.FC = () => {
  const { data: settings, isLoading } = useSettings();
  const updateSettings = useUpdateSettings();

  const [form, setForm] = useState({
    scanFrequency: 15,
    maxEmailsPerScan: 50,
    autoSummarize: true,
    priorityEnabled: true,
    notificationsEnabled: true,
  });

  useEffect(() => {
    if (settings) setForm(settings);
  }, [settings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSettings.mutateAsync(form);
  };

  if (isLoading) return (
    <DashboardLayout>
      <LoadingSpinner text="Loading settings..." />
    </DashboardLayout>
  );

  return (
    <DashboardLayout>
      <div className="max-w-2xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
          <p className="text-gray-500 mt-1">Configure your email scanning preferences.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Scan Settings */}
          <div className="card space-y-5">
            <h2 className="font-semibold text-gray-900">Scan Settings</h2>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Scan Frequency (minutes)
              </label>
              <input
                type="number"
                min={5}
                max={1440}
                value={form.scanFrequency}
                onChange={(e) => setForm({ ...form, scanFrequency: parseInt(e.target.value, 10) })}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
              <p className="text-xs text-gray-400 mt-1">How often to automatically scan your inbox (Pro only)</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Max Emails Per Scan
              </label>
              <input
                type="number"
                min={10}
                max={500}
                value={form.maxEmailsPerScan}
                onChange={(e) => setForm({ ...form, maxEmailsPerScan: parseInt(e.target.value, 10) })}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
          </div>

          {/* AI Settings */}
          <div className="card space-y-4">
            <h2 className="font-semibold text-gray-900">AI Features</h2>

            {[
              { key: 'autoSummarize', label: 'Auto-summarize emails', desc: 'Automatically generate AI summaries for new emails' },
              { key: 'priorityEnabled', label: 'Priority inbox', desc: 'AI ranks emails by urgency and importance' },
              { key: 'notificationsEnabled', label: 'Notifications', desc: 'Get notified about urgent emails' },
            ].map(({ key, label, desc }) => (
              <div key={key} className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-700">{label}</p>
                  <p className="text-xs text-gray-400">{desc}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, [key]: !form[key as keyof typeof form] })}
                  className={`relative inline-flex h-6 w-11 flex-shrink-0 rounded-full border-2 border-transparent transition-colors cursor-pointer focus:outline-none ${
                    form[key as keyof typeof form] ? 'bg-brand-600' : 'bg-gray-200'
                  }`}
                  role="switch"
                  aria-checked={Boolean(form[key as keyof typeof form])}
                >
                  <span
                    className={`inline-block h-5 w-5 rounded-full bg-white shadow ring-0 transition-transform ${
                      form[key as keyof typeof form] ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            ))}
          </div>

          {/* Save button */}
          <div className="flex items-center justify-between">
            <div>
              {updateSettings.isSuccess && (
                <p className="text-sm text-green-600">✓ Settings saved successfully</p>
              )}
              {updateSettings.isError && (
                <p className="text-sm text-red-600">Failed to save settings</p>
              )}
            </div>
            <button
              type="submit"
              disabled={updateSettings.isPending}
              className="btn-primary flex items-center gap-2"
            >
              {updateSettings.isPending ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {updateSettings.isPending ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
};
