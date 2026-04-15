import React from 'react';
import { format } from 'date-fns';
import { Tag, Zap, Star, Paperclip, ArrowLeft } from 'lucide-react';
import { PriorityBadge } from '../ui/PriorityBadge';
import { LoadingSpinner } from '../ui/LoadingSpinner';
import { useEmail, useAnalyzeEmail } from '../../hooks/useApi';

interface EmailDetailProps {
  emailId: string;
  onBack?: () => void;
}

export const EmailDetail: React.FC<EmailDetailProps> = ({ emailId, onBack }) => {
  const { data: email, isLoading } = useEmail(emailId);
  const analyze = useAnalyzeEmail();

  if (isLoading) return <LoadingSpinner text="Loading email..." />;
  if (!email) return <div className="text-center text-gray-500 py-12">Email not found</div>;

  return (
    <div className="max-w-4xl mx-auto">
      {onBack && (
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 mb-4 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </button>
      )}

      <div className="card">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-start justify-between gap-4 mb-3">
            <h1 className="text-xl font-semibold text-gray-900">{email.subject}</h1>
            <PriorityBadge priority={email.aiPriority} size="md" />
          </div>
          <div className="flex items-center gap-4 text-sm text-gray-500">
            <span className="font-medium text-gray-700">
              {email.fromName || email.fromEmail}
              {email.fromName && (
                <span className="font-normal text-gray-400"> &lt;{email.fromEmail}&gt;</span>
              )}
            </span>
            <span>{format(new Date(email.receivedAt), 'MMM d, yyyy h:mm a')}</span>
            {email.isStarred && <Star className="h-4 w-4 text-yellow-400 fill-yellow-400" />}
            {email.hasAttachments && (
              <span className="flex items-center gap-1">
                <Paperclip className="h-4 w-4" /> Attachments
              </span>
            )}
          </div>
        </div>

        {/* AI Analysis Card */}
        {email.analyzedAt ? (
          <div className="mb-6 bg-gradient-to-r from-brand-50 to-purple-50 rounded-xl p-4 border border-brand-100">
            <div className="flex items-center gap-2 mb-3">
              <Zap className="h-4 w-4 text-brand-600" />
              <span className="text-sm font-semibold text-brand-700">AI Analysis</span>
              {email.aiCategory && (
                <span className="ml-auto text-xs bg-white border border-brand-200 text-brand-600 px-2 py-0.5 rounded-full">
                  {email.aiCategory}
                </span>
              )}
            </div>

            {email.aiSummary && (
              <p className="text-sm text-gray-700 mb-3">{email.aiSummary}</p>
            )}

            {email.aiActionItems.length > 0 && (
              <div className="mb-3">
                <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2">
                  Action Items
                </p>
                <ul className="space-y-1">
                  {email.aiActionItems.map((item, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                      <span className="text-brand-500 mt-0.5">✓</span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {email.aiKeywords.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {email.aiKeywords.map((kw, i) => (
                  <span
                    key={i}
                    className="flex items-center gap-1 text-xs bg-white border border-gray-200 text-gray-600 px-2 py-0.5 rounded-full"
                  >
                    <Tag className="h-3 w-3" /> {kw}
                  </span>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="mb-6 flex items-center justify-between p-4 bg-gray-50 rounded-xl border border-gray-200">
            <p className="text-sm text-gray-500">This email hasn't been analyzed yet.</p>
            <button
              onClick={() => analyze.mutate(emailId)}
              disabled={analyze.isPending}
              className="btn-primary text-sm py-1.5"
            >
              {analyze.isPending ? 'Analyzing...' : 'Analyze with AI'}
            </button>
          </div>
        )}

        {/* Email body */}
        <div className="border-t border-gray-100 pt-4">
          {email.bodyHtml ? (
            <div
              className="prose prose-sm max-w-none text-gray-700"
              dangerouslySetInnerHTML={{ __html: email.bodyHtml }}
            />
          ) : (
            <pre className="text-sm text-gray-700 whitespace-pre-wrap font-sans leading-relaxed">
              {email.bodyText || email.snippet}
            </pre>
          )}
        </div>
      </div>
    </div>
  );
};
