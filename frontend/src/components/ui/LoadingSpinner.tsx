import React from 'react';
import { Loader2 } from 'lucide-react';

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  text?: string;
}

const sizeMap = { sm: 'h-4 w-4', md: 'h-8 w-8', lg: 'h-12 w-12' };

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({ size = 'md', text }) => (
  <div className="flex flex-col items-center justify-center gap-3 py-12">
    <Loader2 className={`${sizeMap[size]} animate-spin text-brand-600`} />
    {text && <p className="text-gray-500 text-sm">{text}</p>}
  </div>
);

export const FullPageSpinner: React.FC = () => (
  <div className="min-h-screen flex items-center justify-center bg-gray-50">
    <LoadingSpinner size="lg" text="Loading MailMind..." />
  </div>
);
