import React, { useState, useEffect, useMemo } from 'react';
import {
  getAllApplicationsAdminApi,
  updateApplicationStatusApi,
  getJobsApi,
} from '../../services/api';
import { Application, Job } from '../../types';
import { useToast } from '../../context/ToastContext';
import { Search, ClipboardList, User } from 'lucide-react';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { TableSkeleton } from '../../components/ui/Skeleton';
import { StudentDetailModal } from '../../components/admin/StudentDetailModal';

const STATUS_OPTIONS = [
  'All',
  'Applied',
  'Under Review',
  'Shortlisted',
  'Interview Scheduled',
  'Selected',
  'Rejected',
];

export const AdminApplications: React.FC = () => {
  const { showToast } = useToast();
  const [allApplications, setAllApplications] = useState<Application[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [selectedStatus, setSelectedStatus] = useState<string>('All');
  const [selectedJobId, setSelectedJobId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [inspectedStudentId, setInspectedStudentId] = useState<number | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [appsData, jobsData] = await Promise.all([
        getAllApplicationsAdminApi(),
        getJobsApi({ include_inactive: true, limit: 100 } as any).catch(() => []),
      ]);
      setAllApplications(appsData);
      setJobs(jobsData);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to load candidate applications.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleStatusChange = async (app: Application, newStatus: string) => {
    setUpdatingId(app.id);
    setError(null);
    try {
      await updateApplicationStatusApi(app.id, newStatus);
      setAllApplications((prev) =>
        prev.map((a) => (a.id === app.id ? { ...a, status: newStatus } : a))
      );
      showToast(`${app.student_name} updated to "${newStatus}".`, 'success');
    } catch (err: any) {
      const msg = err.response?.data?.detail || 'Failed to update application status.';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { All: allApplications.length };
    for (const a of allApplications) {
      counts[a.status] = (counts[a.status] || 0) + 1;
    }
    return counts;
  }, [allApplications]);

  const filteredApplications = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allApplications.filter((app) => {
      const matchesStatus = selectedStatus === 'All' || app.status === selectedStatus;
      const matchesJob = selectedJobId === 'all' || app.job_id === Number(selectedJobId);
      const matchesQuery =
        !q ||
        app.student_name.toLowerCase().includes(q) ||
        app.student_email.toLowerCase().includes(q) ||
        app.job_title.toLowerCase().includes(q) ||
        app.company_name.toLowerCase().includes(q);
      return matchesStatus && matchesJob && matchesQuery;
    });
  }, [allApplications, selectedStatus, selectedJobId, searchQuery]);

  const selectToneClass = (status: string) => {
    if (status === 'Selected') return 'bg-emerald-50 text-emerald-800 border-emerald-300';
    if (status === 'Shortlisted' || status === 'Interview Scheduled')
      return 'bg-brand-50 text-brand-700 border-brand-200';
    if (status === 'Under Review') return 'bg-amber-50 text-amber-800 border-amber-300';
    if (status === 'Rejected') return 'bg-rose-50 text-rose-800 border-rose-300';
    return 'bg-canvas text-ink border-border-strong';
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <PageHeader
        eyebrow="Applicant Screening"
        title="Candidate Applications"
        description="Inspect applicant CGPA and deterministic skill match percentages, open full student profiles, and advance shortlist stages."
      />

      {/* Filter Bar */}
      <div className="bg-surface p-4 rounded-lg border border-border space-y-4">
        <div className="flex flex-wrap gap-2">
          {STATUS_OPTIONS.map((status) => {
            const active = selectedStatus === status;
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
                  className={`font-mono text-[11px] px-1.5 rounded ${
                    active ? 'bg-brand-700 text-brand-100' : 'bg-surface text-ink-muted'
                  }`}
                >
                  {statusCounts[status] || 0}
                </span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-ink-muted">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              placeholder="Search candidate, email, role, or company..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm rounded-md border border-border-strong bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
            />
          </div>

          <select
            value={selectedJobId}
            onChange={(e) => setSelectedJobId(e.target.value)}
            aria-label="Filter by job drive"
            className="w-full px-3 py-2 text-sm rounded-md border border-border-strong bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
          >
            <option value="all">All Hiring Drives</option>
            {jobs.map((j) => (
              <option key={j.id} value={j.id}>
                {j.title} — {j.company_name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 flex items-center justify-between gap-4 text-xs text-rose-900">
          <span>{error}</span>
          <Button variant="outline" size="sm" onClick={loadData}>
            Retry
          </Button>
        </div>
      )}

      {loading ? (
        <TableSkeleton />
      ) : filteredApplications.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="w-5 h-5" />}
          title="No candidate applications match"
          description="Adjust the status filter, hiring drive selector, or search query."
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSelectedStatus('All');
                setSelectedJobId('all');
                setSearchQuery('');
              }}
            >
              Reset filters
            </Button>
          }
        />
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block bg-surface rounded-lg border border-border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-border text-left text-xs">
                <thead className="bg-canvas text-ink-muted uppercase tracking-wider font-semibold">
                  <tr>
                    <th className="px-5 py-3.5">Candidate</th>
                    <th className="px-5 py-3.5">Academic Standing</th>
                    <th className="px-5 py-3.5">Target Drive</th>
                    <th className="px-5 py-3.5">Skill Match</th>
                    <th className="px-5 py-3.5">Applied</th>
                    <th className="px-5 py-3.5">Workflow Stage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-ink-secondary">
                  {filteredApplications.map((app) => (
                    <tr key={app.id} className="hover:bg-canvas/60 transition-colors">
                      <td className="px-5 py-4">
                        <button
                          type="button"
                          onClick={() => setInspectedStudentId(app.student_id)}
                          className="font-bold text-ink text-sm hover:text-brand-600 hover:underline text-left flex items-center gap-1.5"
                        >
                          <User className="w-3.5 h-3.5 text-ink-muted" />
                          <span>{app.student_name}</span>
                        </button>
                        <div className="text-ink-muted font-mono text-[11px] mt-0.5">
                          {app.student_email}
                        </div>
                        <div className="text-[11px] text-ink-secondary">
                          {app.student_department || 'Department N/A'}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="font-mono font-bold text-ink">
                          {app.student_cgpa ? `${app.student_cgpa} CGPA` : 'Not set'}
                        </div>
                        <div className="text-ink-muted text-[11px]">
                          Class of {app.student_graduation_year || 2026}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="font-semibold text-ink">{app.job_title}</div>
                        <div className="text-ink-muted text-[11px]">
                          {app.company_name} • {app.job_type}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span className="font-mono font-bold text-ink bg-canvas px-2 py-0.5 rounded border border-border tabular-nums">
                          {app.match_percentage}%
                        </span>
                      </td>
                      <td className="px-5 py-4 text-ink-muted font-mono">
                        {new Date(app.applied_at).toLocaleDateString()}
                      </td>
                      <td className="px-5 py-4">
                        <select
                          value={app.status}
                          disabled={updatingId === app.id}
                          onChange={(e) => handleStatusChange(app, e.target.value)}
                          aria-label={`Update status for ${app.student_name}`}
                          className={`px-2.5 py-1.5 text-xs font-semibold rounded-md border transition-colors focus:outline-none focus:ring-2 focus:ring-brand-600/20 ${selectToneClass(
                            app.status
                          )}`}
                        >
                          <option value="Applied">Applied</option>
                          <option value="Under Review">Under Review</option>
                          <option value="Shortlisted">Shortlisted</option>
                          <option value="Interview Scheduled">Interview Scheduled</option>
                          <option value="Selected">Selected</option>
                          <option value="Rejected">Rejected</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden space-y-3">
            {filteredApplications.map((app) => (
              <div
                key={app.id}
                className="bg-surface rounded-lg border border-border p-4 space-y-3 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <button
                      type="button"
                      onClick={() => setInspectedStudentId(app.student_id)}
                      className="text-sm font-bold text-ink hover:text-brand-600 underline-offset-2 hover:underline text-left"
                    >
                      {app.student_name}
                    </button>
                    <p className="text-ink-muted">
                      {app.job_title} • {app.company_name}
                    </p>
                  </div>
                  <span className="font-mono font-bold text-ink bg-canvas px-2 py-0.5 rounded border border-border">
                    {app.match_percentage}%
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-border">
                  <span className="text-ink-muted font-mono">
                    {app.student_cgpa ? `${app.student_cgpa} CGPA` : 'CGPA N/A'}
                  </span>
                  <select
                    value={app.status}
                    disabled={updatingId === app.id}
                    onChange={(e) => handleStatusChange(app, e.target.value)}
                    className={`px-2.5 py-1.5 text-xs font-semibold rounded-md border ${selectToneClass(
                      app.status
                    )}`}
                  >
                    <option value="Applied">Applied</option>
                    <option value="Under Review">Under Review</option>
                    <option value="Shortlisted">Shortlisted</option>
                    <option value="Interview Scheduled">Interview Scheduled</option>
                    <option value="Selected">Selected</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <StudentDetailModal
        studentId={inspectedStudentId}
        onClose={() => setInspectedStudentId(null)}
      />
    </div>
  );
};
