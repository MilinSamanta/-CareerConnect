import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getStudentDashboardApi, getStudentProfileApi } from '../../services/api';
import { Job, StudentDashboardStats, StudentProfile } from '../../types';
import {
  FileText,
  Target,
  Layers,
  ArrowRight,
  AlertTriangle,
  Building2,
  MapPin,
  TrendingUp,
  CheckCircle2,
  Circle,
  UserCheck,
} from 'lucide-react';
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
import { Badge } from '../../components/ui/Badge';
import { DashboardSkeleton } from '../../components/ui/Skeleton';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { JobDetailModal } from '../../components/jobs/JobDetailModal';

export const StudentDashboard: React.FC = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState<StudentDashboardStats | null>(null);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);

  const loadDashboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const [dashData, profData] = await Promise.all([
        getStudentDashboardApi(),
        getStudentProfileApi().catch(() => null),
      ]);
      setStats(dashData);
      setProfile(profData);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to load dashboard metrics.');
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
          <span>{error || 'Unable to retrieve dashboard information.'}</span>
          <Button variant="outline" size="sm" onClick={loadDashboard}>
            Retry
          </Button>
        </div>
      </div>
    );
  }

  const chartData = stats.application_status_distribution.map((d) => ({
    name: d.status,
    count: d.count,
  }));

  const readinessItems = [
    {
      label: 'Academic profile & CGPA recorded',
      done: Boolean(profile?.cgpa && profile?.department),
      to: '/student/profile',
      cta: 'Complete profile',
    },
    {
      label: 'Digital PDF resume uploaded',
      done: stats.has_resume,
      to: '/student/resumes',
      cta: 'Upload PDF',
    },
    {
      label: 'Verified technical skills added',
      done: stats.verified_skills_count > 0,
      to: '/student/profile',
      cta: 'Add skills',
    },
    {
      label: 'Applied to a campus drive',
      done: stats.total_applications > 0,
      to: '/jobs',
      cta: 'Browse drives',
    },
  ];
  const completedCount = readinessItems.filter((r) => r.done).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <PageHeader
        eyebrow="Student Workspace"
        title={`Welcome back, ${user?.fullName}`}
        description={`Verified Skills: ${stats.verified_skills_count} • Resume Status: ${
          stats.has_resume ? 'Uploaded' : 'Pending Upload'
        }${profile?.cgpa ? ` • CGPA: ${profile.cgpa}` : ''}`}
        actions={
          <>
            <Link to="/student/resumes">
              <Button variant="outline" size="sm" iconLeft={<FileText className="w-3.5 h-3.5" />}>
                Manage Resumes
              </Button>
            </Link>
            <Link to="/jobs">
              <Button variant="primary" size="sm" iconRight={<ArrowRight className="w-3.5 h-3.5" />}>
                Browse Open Drives
              </Button>
            </Link>
          </>
        }
      />

      {/* Actionable Resume Notice */}
      {!stats.has_resume && (
        <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-950">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-700 flex-shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold">Resume upload recommended:</span> Upload your digital
              PDF resume so PyMuPDF can extract your competencies and keep your profile drive-ready.
            </div>
          </div>
          <Link to="/student/resumes" className="font-semibold text-amber-950 underline whitespace-nowrap">
            Upload PDF now →
          </Link>
        </div>
      )}

      {/* Key Metrics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-surface p-4 rounded-lg border border-border space-y-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            Active Drives
          </span>
          <div className="text-2xl font-bold font-mono text-ink tabular-nums">
            {stats.total_available_jobs}
          </div>
          <p className="text-xs text-ink-muted">Open on campus</p>
        </div>

        <div className="bg-surface p-4 rounded-lg border border-border space-y-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            Strong Matches
          </span>
          <div className="text-2xl font-bold font-mono text-brand-700 tabular-nums">
            {stats.matching_jobs_count}
          </div>
          <p className="text-xs text-ink-muted">≥ 50% skill overlap</p>
        </div>

        <div className="bg-surface p-4 rounded-lg border border-border space-y-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            Applications
          </span>
          <div className="text-2xl font-bold font-mono text-ink tabular-nums">
            {stats.total_applications}
          </div>
          <p className="text-xs text-ink-muted">Submitted to date</p>
        </div>

        <div className="bg-surface p-4 rounded-lg border border-border space-y-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            Shortlisted
          </span>
          <div className="text-2xl font-bold font-mono text-brand-700 tabular-nums">
            {stats.shortlisted_count}
          </div>
          <p className="text-xs text-ink-muted">In interview rounds</p>
        </div>

        <div className="bg-surface p-4 rounded-lg border border-border space-y-1 col-span-2 lg:col-span-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            Selected / Offers
          </span>
          <div className="text-2xl font-bold font-mono text-emerald-700 tabular-nums">
            {stats.selected_count}
          </div>
          <p className="text-xs text-ink-muted">Confirmed offers</p>
        </div>
      </div>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left 8 Columns: Matching Drives & Recent Applications */}
        <div className="lg:col-span-8 space-y-6">
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-ink flex items-center gap-2">
                <Target className="w-4 h-4 text-brand-600" />
                <span>Recommended Campus Drives</span>
              </h2>
              <Link
                to="/jobs"
                className="text-xs font-semibold text-brand-600 hover:underline inline-flex items-center gap-1"
              >
                <span>View all drives</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {stats.recent_jobs.length === 0 ? (
              <div className="p-8 text-center bg-surface rounded-lg border border-border text-sm text-ink-muted">
                No active recruitment drives posted right now.
              </div>
            ) : (
              <div className="bg-surface rounded-lg border border-border divide-y divide-border overflow-hidden">
                {stats.recent_jobs.slice(0, 4).map((job) => (
                  <div
                    key={job.id}
                    className="p-4 sm:p-5 hover:bg-canvas/70 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-2 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-ink">{job.title}</h3>
                        <Badge tone="neutral">{job.job_type}</Badge>
                        {job.has_applied && <Badge tone="success">Applied</Badge>}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-secondary">
                        <span className="inline-flex items-center gap-1 font-medium text-ink">
                          <Building2 className="w-3.5 h-3.5 text-ink-muted" />
                          {job.company_name}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-ink-muted" />
                          {job.location}
                        </span>
                        <span className="font-mono text-ink-muted">
                          {job.salary_range || 'Competitive'}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {job.required_skills.slice(0, 5).map((s, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 bg-canvas text-ink-secondary rounded text-[11px] border border-border"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 flex-shrink-0">
                      {job.match_percentage !== null && job.match_percentage !== undefined && (
                        <span
                          className={`font-mono text-xs font-bold px-2.5 py-1 rounded border tabular-nums ${
                            job.match_percentage >= 75
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : job.match_percentage >= 50
                              ? 'bg-brand-50 text-brand-700 border-brand-200'
                              : 'bg-subtle text-ink-secondary border-border'
                          }`}
                        >
                          {job.match_percentage}% overlap
                        </span>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedJob(job)}
                        iconRight={<ArrowRight className="w-3.5 h-3.5" />}
                      >
                        {job.has_applied ? 'View Drive' : 'Inspect & Apply'}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Recent Applications Summary */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-ink flex items-center gap-2">
                <Layers className="w-4 h-4 text-brand-600" />
                <span>Recent Applications</span>
              </h2>
              <Link
                to="/student/applications"
                className="text-xs font-semibold text-brand-600 hover:underline inline-flex items-center gap-1"
              >
                <span>Full tracker</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {stats.recent_applications.length === 0 ? (
              <div className="p-6 text-center bg-surface rounded-lg border border-border text-xs text-ink-muted">
                You haven&apos;t submitted any applications yet. Inspect a drive above to apply.
              </div>
            ) : (
              <div className="bg-surface rounded-lg border border-border divide-y divide-border overflow-hidden">
                {stats.recent_applications.map((app) => (
                  <div
                    key={app.id}
                    className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-ink text-sm">{app.job_title}</div>
                      <div className="text-ink-muted mt-0.5">
                        {app.company_name} • Applied {new Date(app.applied_at).toLocaleDateString()}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-ink-secondary tabular-nums">
                        {app.match_percentage}% match
                      </span>
                      <StatusBadge status={app.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right 4 Columns: Readiness Checklist + Pipeline Chart + Quick Tools */}
        <div className="lg:col-span-4 space-y-6">
          {/* Placement Readiness Checklist */}
          <div className="bg-surface p-5 rounded-lg border border-border space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-ink flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-brand-600" />
                <span>Placement Readiness</span>
              </h2>
              <span className="font-mono text-xs font-semibold text-brand-700 bg-brand-50 px-2 py-0.5 rounded border border-brand-200 tabular-nums">
                {completedCount}/{readinessItems.length}
              </span>
            </div>

            <div className="w-full h-1.5 rounded-full bg-subtle overflow-hidden">
              <div
                className="h-full bg-brand-600 transition-all"
                style={{ width: `${(completedCount / readinessItems.length) * 100}%` }}
              />
            </div>

            <ul className="space-y-2.5 text-xs">
              {readinessItems.map((item, idx) => (
                <li key={idx} className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {item.done ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-700 flex-shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-ink-muted flex-shrink-0" />
                    )}
                    <span className={item.done ? 'text-ink-muted line-through' : 'text-ink font-medium'}>
                      {item.label}
                    </span>
                  </div>
                  {!item.done && (
                    <Link
                      to={item.to}
                      className="text-brand-600 font-semibold hover:underline whitespace-nowrap"
                    >
                      {item.cta}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* Pipeline Chart */}
          <div className="bg-surface p-5 rounded-lg border border-border space-y-4">
            <h2 className="text-sm font-bold text-ink flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-brand-600" />
              <span>Application Pipeline</span>
            </h2>

            {chartData.length === 0 ? (
              <div className="py-10 text-center text-xs text-ink-muted">
                Submit an application to visualize stage distribution.
              </div>
            ) : (
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E4E1D8" />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#717985' }} interval={0} />
                    <YAxis tick={{ fontSize: 10, fill: '#717985' }} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        fontSize: '12px',
                        borderRadius: '6px',
                        border: '1px solid #E4E1D8',
                        backgroundColor: '#FFFFFF',
                      }}
                    />
                    <Bar dataKey="count" fill="#1B3B5A" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Workspace Shortcuts */}
          <div className="bg-surface p-5 rounded-lg border border-border space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Student Tools
            </h3>
            <div className="space-y-2">
              <Link
                to="/student/resumes"
                className="p-3 rounded-md border border-border hover:border-border-strong hover:bg-canvas flex items-center justify-between text-xs font-semibold text-ink transition-colors"
              >
                <span className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-brand-600" />
                  Resume PDF Parser
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-ink-muted" />
              </Link>

              <Link
                to="/student/skill-gaps"
                className="p-3 rounded-md border border-border hover:border-border-strong hover:bg-canvas flex items-center justify-between text-xs font-semibold text-ink transition-colors"
              >
                <span className="flex items-center gap-2">
                  <Target className="w-4 h-4 text-brand-600" />
                  Skill Gap Diagnostic
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-ink-muted" />
              </Link>

              <Link
                to="/student/applications"
                className="p-3 rounded-md border border-border hover:border-border-strong hover:bg-canvas flex items-center justify-between text-xs font-semibold text-ink transition-colors"
              >
                <span className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-brand-600" />
                  Application Tracker
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-ink-muted" />
              </Link>
            </div>
          </div>
        </div>
      </div>

      <JobDetailModal
        job={selectedJob}
        onClose={() => setSelectedJob(null)}
        onApplied={() => loadDashboard()}
      />
    </div>
  );
};
