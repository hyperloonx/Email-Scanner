import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Zap, Mail, Star, Shield, ArrowRight, Check } from 'lucide-react';
import { authApi } from '../services/emailService';
import { useCurrentUser } from '../hooks/useApi';

const features = [
  {
    icon: Mail,
    title: 'Gmail Integration',
    desc: 'Connect your Gmail in one click via secure OAuth.',
  },
  {
    icon: Zap,
    title: 'AI Summarization',
    desc: 'Get concise AI summaries of every email automatically.',
  },
  {
    icon: Star,
    title: 'Priority Inbox',
    desc: 'Never miss urgent emails — AI ranks them for you.',
  },
  {
    icon: Shield,
    title: 'Action Items',
    desc: 'AI extracts action items so you know exactly what to do.',
  },
];

export const LandingPage: React.FC = () => {
  const { data: user } = useCurrentUser();
  const navigate = useNavigate();

  const handleLogin = async () => {
    const { url } = await authApi.getLoginUrl();
    window.location.href = url;
  };

  React.useEffect(() => {
    if (user) navigate('/dashboard');
  }, [user, navigate]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-brand-50">
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 py-4 max-w-6xl mx-auto">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-brand-600 rounded-lg flex items-center justify-center">
            <Zap className="h-5 w-5 text-white" />
          </div>
          <span className="text-xl font-bold text-gray-900">MailMind</span>
        </div>
        <button onClick={handleLogin} className="btn-primary flex items-center gap-2">
          Sign In with Gmail
        </button>
      </nav>

      {/* Hero */}
      <section className="max-w-5xl mx-auto px-6 pt-20 pb-16 text-center">
        <div className="inline-flex items-center gap-2 bg-brand-50 text-brand-700 px-3 py-1.5 rounded-full text-sm font-medium mb-6 border border-brand-100">
          <Zap className="h-3.5 w-3.5" /> Powered by GPT-4o mini
        </div>
        <h1 className="text-5xl md:text-6xl font-extrabold text-gray-900 leading-tight mb-6">
          Your AI-Powered
          <span className="text-brand-600"> Email Agent</span>
        </h1>
        <p className="text-xl text-gray-500 max-w-2xl mx-auto mb-10">
          MailMind scans your Gmail inbox, generates AI summaries, prioritizes urgent emails, and
          extracts action items — so you can focus on what matters.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <button
            onClick={handleLogin}
            className="btn-primary flex items-center justify-center gap-2 text-base px-6 py-3"
          >
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="w-5 h-5" />
            Continue with Gmail
            <ArrowRight className="h-4 w-4" />
          </button>
          <button
            onClick={() => document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth' })}
            className="btn-secondary text-base px-6 py-3"
          >
            View Pricing
          </button>
        </div>
        <p className="text-sm text-gray-400 mt-4">Free plan available · No credit card required</p>
      </section>

      {/* Features */}
      <section className="max-w-5xl mx-auto px-6 py-16">
        <h2 className="text-3xl font-bold text-gray-900 text-center mb-12">
          Everything you need
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="card text-center">
              <div className="w-12 h-12 bg-brand-50 rounded-xl flex items-center justify-center mx-auto mb-4">
                <Icon className="h-6 w-6 text-brand-600" />
              </div>
              <h3 className="font-semibold text-gray-900 mb-2">{title}</h3>
              <p className="text-sm text-gray-500">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="max-w-4xl mx-auto px-6 py-16">
        <h2 className="text-3xl font-bold text-gray-900 text-center mb-12">Simple Pricing</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Free */}
          <div className="card">
            <h3 className="text-xl font-bold text-gray-900 mb-1">Free</h3>
            <p className="text-3xl font-extrabold text-gray-900 mb-1">
              $0<span className="text-lg font-normal text-gray-400">/mo</span>
            </p>
            <p className="text-sm text-gray-500 mb-6">Perfect for getting started</p>
            <ul className="space-y-3 mb-8">
              {['50 emails per scan', 'Basic AI summaries', 'Top 10 priority emails', '1 scan/day'].map(
                (f) => (
                  <li key={f} className="flex items-center gap-2 text-sm text-gray-600">
                    <Check className="h-4 w-4 text-green-500 flex-shrink-0" /> {f}
                  </li>
                )
              )}
            </ul>
            <button onClick={handleLogin} className="btn-secondary w-full">
              Get Started Free
            </button>
          </div>

          {/* Pro */}
          <div className="card border-brand-300 shadow-brand-100 shadow-lg relative">
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-brand-600 text-white text-xs font-semibold px-3 py-1 rounded-full">
              Most Popular
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-1">Pro</h3>
            <p className="text-3xl font-extrabold text-gray-900 mb-1">
              $9.99<span className="text-lg font-normal text-gray-400">/mo</span>
            </p>
            <p className="text-sm text-gray-500 mb-6">For power users & teams</p>
            <ul className="space-y-3 mb-8">
              {[
                'Unlimited email scans',
                'Advanced AI analysis',
                'Full priority inbox',
                'Action item extraction',
                'Email categories & keywords',
                'Scan every 15 minutes',
                'Priority support',
              ].map((f) => (
                <li key={f} className="flex items-center gap-2 text-sm text-gray-700">
                  <Check className="h-4 w-4 text-brand-600 flex-shrink-0" /> {f}
                </li>
              ))}
            </ul>
            <button onClick={handleLogin} className="btn-primary w-full">
              Start Pro — $9.99/mo
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="text-center py-8 text-sm text-gray-400 border-t border-gray-100">
        © {new Date().getFullYear()} MailMind · Built with React, Node.js & OpenAI
      </footer>
    </div>
  );
};
