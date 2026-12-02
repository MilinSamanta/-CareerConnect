import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { checkHealth } from '../../services/api';

export const Footer: React.FC = () => {
  const [apiStatus, setApiStatus] = useState<'checking' | 'online' | 'offline'>('checking');

  useEffect(() => {
    let mounted = true;
    checkHealth()
      .then(() => {
        if (mounted) setApiStatus('online');
      })
      .catch(() => {
        if (mounted) setApiStatus('offline');
      });
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <footer className="bg-surface border-t border-border mt-auto">
      <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-xs text-ink-muted">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="font-semibold text-ink">CareerConnect</span>
            <span>© {new Date().getFullYear()} Institutional Placement Management Platform</span>
            <span
              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-canvas border border-border font-mono text-[11px]"
              title="Live backend API connection status"
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  apiStatus === 'online'
                    ? 'bg-emerald-600'
                    : apiStatus === 'offline'
                    ? 'bg-rose-600'
                    : 'bg-amber-500'
                }`}
              />
              {apiStatus === 'online'
                ? 'API Online'
                : apiStatus === 'offline'
                ? 'API Unreachable'
                : 'Checking API'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link to="/jobs" className="hover:text-ink transition-colors">
              Open Drives
            </Link>
            <Link to="/privacy" className="hover:text-ink transition-colors">
              Privacy Policy
            </Link>
            <Link to="/terms" className="hover:text-ink transition-colors">
              Terms and Conditions
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
