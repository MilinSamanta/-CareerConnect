import React from 'react';
import { Badge } from './Badge';

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const toneMap: Record<string, 'neutral' | 'brand' | 'success' | 'warning' | 'danger'> = {
    Applied: 'neutral',
    'Under Review': 'warning',
    Shortlisted: 'brand',
    'Interview Scheduled': 'brand',
    Selected: 'success',
    Rejected: 'danger',
  };

  const tone = toneMap[status] || 'neutral';
  return (
    <Badge tone={tone} className="font-semibold">
      {status}
    </Badge>
  );
};
