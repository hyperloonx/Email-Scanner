import React from 'react';
import { formatDistanceToNow } from 'date-fns';
import { Paperclip, Star } from 'lucide-react';
import { PriorityBadge } from '../ui/PriorityBadge';
import type { Email } from '../../types';

interface EmailCardProps {
  email: Email;
  onClick: () => void;
  selected?: boolean;
}

export const EmailCard: React.FC<EmailCardProps> = ({ email, onClick, selected = false }) => {
  const timeAgo = formatDistanceToNow(new Date(email.receivedAt), { addSuffix: true });

  return (
    <div
      onClick={onClick}
      className={`flex items-start gap-3 px-4 py-4 border-b border-gray-100 cursor-pointer transition-colors hover:bg-gray-50 ${
        selected ? 'bg-brand-50 border-l-4 border-l-brand-500' : ''
      } ${!email.isRead ? 'bg-blue-50/30' : ''}`}
    >
      {/* Sender avatar */}
      <div className="flex-shrink-0 w-10 h-10 rounded-full bg-brand-100 flex items-center justify-center text-brand-700 font-semibold text-sm">
        {(email.fromName || email.fromEmail)[0].toUpperCase()}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className={`text-sm truncate ${!email.isRead ? 'font-semibold' : 'font-medium'} text-gray-900`}>
            {email.fromName || email.fromEmail}
          </span>
          <div className="flex items-center gap-1 flex-shrink-0">
            {email.isStarred && <Star className="h-3.5 w-3.5 text-yellow-400 fill-yellow-400" />}
            {email.hasAttachments && <Paperclip className="h-3.5 w-3.5 text-gray-400" />}
            <span className="text-xs text-gray-400">{timeAgo}</span>
          </div>
        </div>

        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className={`text-sm truncate ${!email.isRead ? 'font-medium' : ''} text-gray-800`}>
              {email.subject}
            </p>
            {email.aiSummary ? (
              <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{email.aiSummary}</p>
            ) : (
              <p className="text-xs text-gray-400 mt-0.5 line-clamp-1 italic">{email.snippet}</p>
            )}
          </div>
          <div className="flex-shrink-0 mt-0.5">
            <PriorityBadge priority={email.aiPriority} />
          </div>
        </div>

        {email.aiActionItems.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {email.aiActionItems.slice(0, 2).map((item, i) => (
              <span
                key={`${i}-${item}`}
                className="text-xs bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full"
              >
                ✓ {item}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
