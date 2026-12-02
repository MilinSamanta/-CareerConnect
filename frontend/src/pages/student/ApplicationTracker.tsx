import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { getMyApplicationsApi, getJobByIdApi } from '../../services/api';
import { Application, Job } from '../../types';
import { Layers, Building2, MapPin, Search, ArrowRight } from 'lucide-react';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { TableSkeleton } from '../../components/ui/Skeleton';
import { JobDetailModal } from '../../components/jobs/JobDetailModal';

const STATUS_OPTIONS = [
  'All',
  'Applied',
  'Under Review',
  'Shortlisted',
  'Interview Scheduled',
  'Selected',
  'Rejected',
];

const PIPELINE_STAGES = [
  'Applied',
  'Under Review',
  'Shortlisted',
  'Interview Scheduled',
  'Selected',
];

const StageProgress: React.FC<{ status: string }> = ({ status }) => {
  if (status === 'Rejected') {
    return (
      <div className="flex items-center gap-1.5 text-[11px] text-rose-700 font-medium">
        <span className="w-2 h-2 rounded-full bg-rose-600" />
        <span>Closed — Not shortlisted</span>
      </div>
    );
  }

  const idx = PIPELINE_STAGES.indexOf(status);
  const currentStep = idx >= 0 ? idx : 0;

  return (
    <div className="flex items-center gap-1" title={`Stage ${currentStep + 1} of ${PIPELINE_STAGES.length}: ${status}`}>
      {PIPELINE_STAGES.map((stage, i) => (
        <span
          key={stage}
          className={`h-1.5 w-5 rounded-full transition-colors ${
            i <= currentStep
              ? status === 'Selected'
                ? 'bg-emerald-600'
                : 'bg-brand-600'
              : 'bg-border'
          }`}
        />
      ))}
    </div>
  );
};

export const ApplicationTracker: React.FC = () => {
  const [allApplications, setAllApplications] = useState<Application[]>([]);
  const [selectedStatus, setSelectedStatus] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [inspectedJob, setInspectedJob] = useState<Job | null>(null);

  const loadApplications = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getMyApplicationsApi();
      setAllApplications(data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to retrieve application history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApplications();
  }, []);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { All: allApplications.length };
    for (const app of allApplications) {
      counts[app.status] = (counts[app.status] || 0) + 1;
    }
    return counts;
  }, [allApplications]);

  const filteredApplications = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allApplications.filter((app) => {
      const matchesStatus = selectedStatus === 'All' || app.status === selectedStatus;
      const matchesQuery =
        !q ||
        app.job_title.toLowerCase().includes(q) ||
        app.company_name.toLowerCase().includes(q) ||
        app.location.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [allApplications, selectedStatus, searchQuery]);

  const handleInspectJob = async (jobId: number) => {
    try {
      const job = await getJobByIdApi(jobId);
      setInspectedJob(job);
    } catch {
      // ignore if job is no longer accessible
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <PageHeader
        eyebrow="Candidate Pipeline"
        title="Application Status Tracker"
        description="Monitor every submitted campus application from initial review through shortlisting, interviews, and final offers."
        actions={
          <Link to="/jobs">
            <Button variant="primary" size="sm" iconRight={<ArrowRight className="w-3.5 h-3.5" />}>
              Browse Open Drives
            </Button>
          </Link>
        }
      />

      {/* Filter Pills + Search */}
      <div className="bg-surface p-4 rounded-lg border border-border space-y-4">
        <div className="flex flex-wrap gap-2">
          {STATUS_OPTIONS.map((status) => {
            const active = selectedStatus === status;
            const count = statusCounts[status] || 0;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setSelectedStatus(status)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors inline-flex items-center gap-1.5 border ${
                  active
                    ? 'bg-brand-600 text-white border-brand-600'
                    : 'bg-canvas text-ink-secondary border-border hover:border-border-strong'
                }`}
              >
                <span>{status}</span>
                <span
                  className={`font-mono text-[11px] px-1.5 py-0.2 rounded ${
                    active ? 'bg-brand-700 text-brand-100' : 'bg-surface text-ink-muted'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative max-w-sm">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-ink-muted">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            placeholder="Filter by role, company, or location..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm rounded-md border border-border-strong bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
          />
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 flex items-center justify-between gap-4 text-xs text-rose-900">
          <span>{error}</span>
          <Button variant="outline" size="sm" onClick={loadApplications}>
            Retry
          </Button>
        </div>
      )}

      {loading ? (
        <TableSkeleton />
      ) : filteredApplications.length === 0 ? (
        <EmptyState
          icon={<Layers className="w-5 h-5" />}
          title="No applications found"
          description={
            allApplications.length === 0
              ? 'You have not applied to any campus recruitment drives yet.'
              : 'No applications match the selected status or search filter.'
          }
          action={
            allApplications.length === 0 ? (
              <Link to="/jobs">
                <Button variant="primary" size="sm">
                  Explore Open Drives
                </Button>
              </Link>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSelectedStatus('All');
                  setSearchQuery('');
                }}
              >
                Reset filters
              </Button>
            )
          }
        />
      ) : (
        <>
          {/* Desktop Structured Table */}
          <div className="hidden md:block bg-surface rounded-lg border border-border overflow-hidden">
            <table className="min-w-full divide-y divide-border text-left text-xs">
              <thead className="bg-canvas text-ink-muted uppercase tracking-wider font-semibold">
                <tr>
                  <th scope="col" className="px-6 py-3.5">
                    Role & Hiring Partner
                  </th>
                  <th scope="col" className="px-6 py-3.5">
                    Location & Type
                  </th>
                  <th scope="col" className="px-6 py-3.5">
                    Match Score
                  </th>
                  <th scope="col" className="px-6 py-3.5">
                    Stage Progression
                  </th>
                  <th scope="col" className="px-6 py-3.5">
                    Applied
                  </th>
                  <th scope="col" className="px-6 py-3.5 text-right">
                    Details
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-ink-secondary">
                {filteredApplications.map((app) => (
                  <tr key={app.id} className="hover:bg-canvas/60 transition-colors">
                    <td className="px-6 py-4">
                      <div className="font-bold text-ink text-sm">{app.job_title}</div>
                      <div className="flex items-center gap-1.5 text-ink-muted mt-0.5 font-medium">
                        <Building2 className="w-3.5 h-3.5" />
                        <span>{app.company_name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1.5 text-ink">
                        <MapPin className="w-3.5 h-3.5 text-ink-muted" />
                        <span>{app.location}</span>
                      </div>
                      <span className="inline-block mt-1 px-1.5 py-0.5 rounded text-[11px] bg-subtle border border-border text-ink-secondary">
                        {app.job_type}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="font-mono font-bold text-ink tabular-nums">
                        {app.match_percentage}%
                      </span>
                    </td>
                    <td className="px-6 py-4 space-y-1.5">
                      <StatusBadge status={app.status} />
                      <StageProgress status={app.status} />
                    </td>
                    <td className="px-6 py-4 text-ink-muted font-mono">
                      {new Date(app.applied_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleInspectJob(app.job_id)}
                      >
                        View Drive
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Intentional Mobile Card Layout */}
          <div className="md:hidden space-y-3">
            {filteredApplications.map((app) => (
              <div
                key={app.id}
                className="bg-surface rounded-lg border border-border p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-ink">{app.job_title}</h3>
                    <p className="text-xs text-ink-secondary font-medium mt-0.5">
                      {app.company_name} • {app.location}
                    </p>
                  </div>
                  <StatusBadge status={app.status} />
                </div>

                <div className="flex items-center justify-between text-xs pt-2 border-t border-border">
                  <StageProgress status={app.status} />
                  <span className="font-mono font-semibold text-ink tabular-nums">
                    {app.match_percentage}% match
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs text-ink-muted">
                  <span className="font-mono">
                    Applied {new Date(app.applied_at).toLocaleDateString()}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleInspectJob(app.job_id)}
                    className="font-semibold text-brand-600 hover:underline"
                  >
                    View Drive →
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <JobDetailModal job={inspectedJob} onClose={() => setInspectedJob(null)} />
    </div>
  );
};
