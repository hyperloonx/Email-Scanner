import React from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';

export const AuthErrorPage: React.FC = () => {
  const [params] = useSearchParams();
  const message = params.get('message') || 'An authentication error occurred.';

  const messages: Record<string, string> = {
    missing_code: 'Authorization code was missing. Please try again.',
    no_email: 'Could not retrieve your email address from Google.',
    auth_failed: 'Authentication failed. Please try again.',
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full mx-4">
        <div className="card text-center">
          <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="h-8 w-8 text-red-500" />
          </div>
          <h1 className="text-xl font-bold text-gray-900 mb-2">Authentication Failed</h1>
          <p className="text-gray-500 text-sm mb-6">
            {messages[message] || message}
          </p>
          <Link to="/" className="btn-primary">
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
};
