import React from 'react';
import type { Priority } from '../../types';

interface PriorityBadgeProps {
  priority: Priority;
  size?: 'sm' | 'md';
}

const config: Record<Priority, { label: string; className: string }> = {
  URGENT: { label: 'Urgent', className: 'badge-urgent' },
  HIGH: { label: 'High', className: 'badge-high' },
  NORMAL: { label: 'Normal', className: 'badge-normal' },
  LOW: { label: 'Low', className: 'badge-low' },
};

export const PriorityBadge: React.FC<PriorityBadgeProps> = ({ priority, size = 'sm' }) => {
  const { label, className } = config[priority] || config.NORMAL;
  return (
    <span className={`${className} ${size === 'md' ? 'text-sm px-3 py-1' : ''}`}>{label}</span>
  );
};
