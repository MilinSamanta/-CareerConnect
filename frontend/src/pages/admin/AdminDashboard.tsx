import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getAdminDashboardApi } from '../../services/api';
import { AdminDashboardStats } from '../../types';
import { ArrowRight, TrendingUp, School, Plus, ClipboardList } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { DashboardSkeleton } from '../../components/ui/Skeleton';

export const AdminDashboard: React.FC = () => {
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAdminDashboardApi();
      setStats(data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to load administrator metrics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  if (loading) {
    return <DashboardSkeleton />;
  }

  if (error || !stats) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="p-5 rounded-lg bg-rose-50 border border-rose-200 flex items-center justify-between gap-4 text-sm text-rose-900">
          <span>{error || 'Unable to retrieve administrative dashboard.'}</span>
          <Button variant="outline" size="sm" onClick={loadDashboard}>
            Retry
          </Button>
        </div>
      </div>
    );
  }

  const deptData = stats.department_stats.map((d) => ({
    name: d.department.length > 18 ? `${d.department.slice(0, 18)}…` : d.department,
    students: d.total_students,
    placed: d.placed_students,
    rate: d.placement_rate,
  }));

  const statusData = stats.status_distribution.map((s) => ({
    name: s.status,
    count: s.count,
  }));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <PageHeader
        eyebrow="Placement Cell Console"
        title="Institutional Recruitment Overview"
        description="Monitor cohort enrollment, active hiring drives, departmental placement conversion, and recent candidate applications."
        actions={
          <>
            <Link to="/admin/applications">
              <Button variant="outline" size="sm" iconLeft={<ClipboardList className="w-3.5 h-3.5" />}>
                Review Applications
              </Button>
            </Link>
            <Link to="/admin/jobs">
              <Button variant="primary" size="sm" iconLeft={<Plus className="w-3.5 h-3.5" />}>
                Manage Hiring Drives
              </Button>
            </Link>
          </>
        }
      />

      {/* Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-surface p-4 rounded-lg border border-border space-y-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            Registered Students
          </span>
          <div className="text-2xl font-bold font-mono text-ink tabular-nums">
            {stats.total_registered_students}
          </div>
          <p className="text-xs text-ink-muted">Enrolled candidates</p>
        </div>

        <div className="bg-surface p-4 rounded-lg border border-border space-y-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            Active Drives
          </span>
          <div className="text-2xl font-bold font-mono text-ink tabular-nums">
            {stats.total_jobs}
          </div>
          <p className="text-xs text-ink-muted">Open postings</p>
        </div>

        <div className="bg-surface p-4 rounded-lg border border-border space-y-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            Applications
          </span>
          <div className="text-2xl font-bold font-mono text-ink tabular-nums">
            {stats.total_applications}
          </div>
          <p className="text-xs text-ink-muted">Total submissions</p>
        </div>

        <div className="bg-surface p-4 rounded-lg border border-border space-y-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            Shortlisted
          </span>
          <div className="text-2xl font-bold font-mono text-brand-700 tabular-nums">
            {stats.shortlisted_applications}
          </div>
          <p className="text-xs text-ink-muted">Interview stages</p>
        </div>

        <div className="bg-surface p-4 rounded-lg border border-border space-y-1 col-span-2 lg:col-span-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            Confirmed Offers
          </span>
          <div className="text-2xl font-bold font-mono text-emerald-700 tabular-nums">
            {stats.selected_applications}
          </div>
          <p className="text-xs text-ink-muted">Selected candidates</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-surface p-6 rounded-lg border border-border space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-ink flex items-center gap-2">
              <School className="w-4 h-4 text-brand-600" />
              <span>Department Cohort & Placement</span>
            </h2>
            <Link to="/admin/students" className="text-xs font-semibold text-brand-600 hover:underline">
              Directory →
            </Link>
          </div>
          {deptData.length === 0 ? (
            <div className="py-12 text-center text-xs text-ink-muted">
              No departmental statistics available yet.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={deptData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E4E1D8" />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 10, fill: '#4A525D' }}
                    angle={-12}
                    textAnchor="end"
                    interval={0}
                  />
                  <YAxis tick={{ fontSize: 10, fill: '#717985' }} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      fontSize: '12px',
                      borderRadius: '6px',
                      border: '1px solid #E4E1D8',
                    }}
                  />
                  <Bar dataKey="students" fill="#1B3B5A" name="Registered" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="placed" fill="#15803D" name="Placed" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-surface p-6 rounded-lg border border-border space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-ink flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-brand-600" />
              <span>Application Pipeline Distribution</span>
            </h2>
            <Link
              to="/admin/applications"
              className="text-xs font-semibold text-brand-600 hover:underline"
            >
              Manage →
            </Link>
          </div>
          {statusData.length === 0 ? (
            <div className="py-12 text-center text-xs text-ink-muted">
              No application submissions logged yet.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={statusData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E4E1D8" />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#4A525D' }} interval={0} />
                  <YAxis tick={{ fontSize: 10, fill: '#717985' }} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      fontSize: '12px',
                      borderRadius: '6px',
                      border: '1px solid #E4E1D8',
                    }}
                  />
                  <Bar dataKey="count" name="Applications" fill="#35618E" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Recent Applications */}
      <div className="bg-surface rounded-lg border border-border overflow-hidden">
        <div className="px-6 py-4 border-b border-border flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-ink">Recent Candidate Applications</h2>
            <p className="text-xs text-ink-muted">Latest submissions across all campus drives</p>
          </div>
          <Link
            to="/admin/applications"
            className="text-xs font-semibold text-brand-600 hover:underline inline-flex items-center gap-1"
          >
            <span>View all</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {stats.recent_applications.length === 0 ? (
          <div className="p-8 text-center text-xs text-ink-muted">
            No applications submitted yet.
          </div>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="min-w-full divide-y divide-border text-left text-xs">
                <thead className="bg-canvas text-ink-muted font-semibold uppercase tracking-wider">
                  <tr>
                    <th className="px-6 py-3">Candidate</th>
                    <th className="px-6 py-3">Department</th>
                    <th className="px-6 py-3">Target Drive</th>
                    <th className="px-6 py-3">Match</th>
                    <th className="px-6 py-3">Stage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-ink-secondary">
                  {stats.recent_applications.map((app) => (
                    <tr key={app.id} className="hover:bg-canvas/60">
                      <td className="px-6 py-3.5 font-semibold text-ink">{app.student_name}</td>
                      <td className="px-6 py-3.5">{app.student_department || 'N/A'}</td>
                      <td className="px-6 py-3.5 text-ink">
                        {app.job_title}{' '}
                        <span className="text-ink-muted">({app.company_name})</span>
                      </td>
                      <td className="px-6 py-3.5 font-mono font-bold text-ink tabular-nums">
                        {app.match_percentage}%
                      </td>
                      <td className="px-6 py-3.5">
                        <StatusBadge status={app.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="md:hidden divide-y divide-border">
              {stats.recent_applications.map((app) => (
                <div key={app.id} className="p-4 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-ink">{app.student_name}</span>
                    <StatusBadge status={app.status} />
                  </div>
                  <div className="text-ink-secondary">
                    {app.job_title} • {app.company_name}
                  </div>
                  <div className="text-ink-muted font-mono">{app.match_percentage}% skill match</div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
