import React from 'react';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ icon, title, description, action }) => {
  return (
    <div className="bg-surface rounded-lg border border-border px-6 py-12 text-center space-y-3">
      <div className="mx-auto w-10 h-10 rounded-md bg-subtle border border-border flex items-center justify-center text-ink-muted">
        {icon}
      </div>
      <div className="space-y-1 max-w-md mx-auto">
        <h3 className="text-sm font-semibold text-ink">{title}</h3>
        <p className="text-sm text-ink-muted leading-relaxed">{description}</p>
      </div>
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
};
