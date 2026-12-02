import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  MapPin,
  FileCheck2,
  ShieldCheck,
  Compass,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getJobsApi } from '../services/api';
import { Job } from '../types';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { SkeletonBlock } from '../components/ui/Skeleton';
import { JobDetailModal } from '../components/jobs/JobDetailModal';

const STUDENT_STEPS = [
  {
    step: '01',
    title: 'Parse your resume deterministically',
    detail:
      'Upload a standard digital PDF. PyMuPDF extracts technical skills, education, and project records for you to review before importing.',
  },
  {
    step: '02',
    title: 'Inspect exact skill compatibility',
    detail:
      'Every campus job calculates a transparent overlap ratio between your verified skills and the employer’s required competencies.',
  },
  {
    step: '03',
    title: 'Close high-demand skill gaps',
    detail:
      'Identify competencies frequently requested across active campus drives and follow direct links to official documentation.',
  },
  {
    step: '04',
    title: 'Track every stage to selection',
    detail:
      'Monitor application progression from submission through shortlisting, interview scheduling, and formal offer decisions.',
  },
];

const OFFICER_STEPS = [
  {
    step: '01',
    title: 'Publish structured hiring drives',
    detail:
      'Define eligibility criteria, compensation bands, deadlines, and explicit required vs. preferred skill denominators.',
  },
  {
    step: '02',
    title: 'Screen applicants by verified fit',
    detail:
      'Review candidate rosters alongside CGPA, graduation cohort, resume readiness, and deterministic skill match scores.',
  },
  {
    step: '03',
    title: 'Advance recruitment pipelines',
    detail:
      'Update candidate workflow stages cleanly from Under Review to Shortlisted, Interview Scheduled, and Selected.',
  },
  {
    step: '04',
    title: 'Audit departmental placement rates',
    detail:
      'Track aggregate student readiness and placement conversion across engineering departments in one console.',
  },
];

export const Home: React.FC = () => {
  const { isAuthenticated, user } = useAuth();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [jobsError, setJobsError] = useState<string | null>(null);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);

  const loadPreviewJobs = async () => {
    setLoadingJobs(true);
    setJobsError(null);
    try {
      const data = await getJobsApi({ limit: 5 } as any);
      setJobs(data.slice(0, 4));
    } catch {
      setJobsError('Unable to reach the placement server right now.');
    } finally {
      setLoadingJobs(false);
    }
  };

  useEffect(() => {
    loadPreviewJobs();
  }, [isAuthenticated]);

  const portalLink =
    isAuthenticated && user?.role === 'admin'
      ? '/admin/dashboard'
      : isAuthenticated && user?.role === 'student'
      ? '/student/dashboard'
      : '/login';

  const portalLabel =
    isAuthenticated && user?.role === 'admin'
      ? 'Open Placement Console'
      : isAuthenticated && user?.role === 'student'
      ? 'Go to Student Workspace'
      : 'Sign in to Portal';

  return (
    <div className="space-y-16 pb-16">
      {/* Editorial Split Hero + Live Campus Drives Ledger */}
      <section className="border-b border-border bg-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Left Column: Core Positioning */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded bg-subtle border border-border text-xs font-semibold text-ink-secondary">
                <Compass className="w-3.5 h-3.5 text-brand-600" />
                <span>Institutional Campus Placement System</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-ink leading-[1.15]">
                Campus hiring built on transparent, verifiable skill readiness.
              </h1>

              <p className="text-base text-ink-secondary leading-relaxed max-w-2xl">
                CareerConnect connects graduating students and college placement cells in one
                structured workspace—combining deterministic PDF resume parsing, clear skill
                compatibility breakdowns, and auditable application pipelines.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link to="/jobs">
                  <Button variant="primary" size="lg" iconRight={<ArrowRight className="w-4 h-4" />}>
                    Browse Open Drives
                  </Button>
                </Link>
                <Link to={portalLink}>
                  <Button variant="outline" size="lg">
                    {portalLabel}
                  </Button>
                </Link>
              </div>

              {/* Factual System Guarantees */}
              <div className="pt-4 grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-border">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                    <FileCheck2 className="w-4 h-4 text-brand-600" />
                    <span>PyMuPDF Extraction</span>
                  </div>
                  <p className="text-xs text-ink-muted leading-relaxed">
                    Reads digital PDF text layers locally with student review before saving.
                  </p>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                    <CheckCircle2 className="w-4 h-4 text-brand-600" />
                    <span>Rule-Based Match</span>
                  </div>
                  <p className="text-xs text-ink-muted leading-relaxed">
                    Exact required-skill ratio with zero opaque scoring or ranking claims.
                  </p>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                    <ShieldCheck className="w-4 h-4 text-brand-600" />
                    <span>Role-Partitioned</span>
                  </div>
                  <p className="text-xs text-ink-muted leading-relaxed">
                    Separate student and placement officer access controls backed by JWT.
                  </p>
                </div>
              </div>
            </div>

            {/* Right Column: Live Open Drives Ledger */}
            <div className="lg:col-span-5">
              <div className="rounded-lg border border-border bg-canvas overflow-hidden">
                <div className="px-5 py-3.5 bg-surface border-b border-border flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold text-ink">Active Campus Drives</h2>
                    <p className="text-xs text-ink-muted">Live openings from the placement board</p>
                  </div>
                  <Link
                    to="/jobs"
                    className="text-xs font-semibold text-brand-600 hover:underline inline-flex items-center gap-1"
                  >
                    <span>All drives</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>

                <div className="divide-y divide-border">
                  {loadingJobs ? (
                    <div className="p-4 space-y-3 bg-surface">
                      <SkeletonBlock className="h-16 w-full" />
                      <SkeletonBlock className="h-16 w-full" />
                      <SkeletonBlock className="h-16 w-full" />
                    </div>
                  ) : jobsError ? (
                    <div className="p-5 bg-surface text-xs text-rose-800 flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-rose-700" />
                      <div>
                        <p className="font-semibold">{jobsError}</p>
                        <button
                          type="button"
                          onClick={loadPreviewJobs}
                          className="mt-1 font-semibold underline hover:text-rose-950"
                        >
                          Retry loading drives
                        </button>
                      </div>
                    </div>
                  ) : jobs.length === 0 ? (
                    <div className="p-6 bg-surface text-center text-xs text-ink-muted">
                      No active placement drives are published at the moment.
                    </div>
                  ) : (
                    jobs.map((job) => (
                      <button
                        key={job.id}
                        type="button"
                        onClick={() => setSelectedJob(job)}
                        className="w-full text-left px-5 py-4 bg-surface hover:bg-canvas transition-colors flex items-start justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="text-sm font-semibold text-ink truncate">{job.title}</div>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-ink-muted">
                            <span className="inline-flex items-center gap-1 text-ink-secondary font-medium">
                              <Building2 className="w-3.5 h-3.5" />
                              {job.company_name}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5" />
                              {job.location}
                            </span>
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                          <Badge tone="neutral">{job.job_type}</Badge>
                          <span className="text-[11px] font-mono text-ink-muted tabular-nums">
                            {job.required_skills.length} req. skills
                          </span>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Two-Track Structured Workflow Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="max-w-2xl space-y-1.5">
          <div className="text-xs font-semibold uppercase tracking-wider text-brand-600">
            Core Workflows
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-ink">
            Designed around how campus placements actually run
          </h2>
          <p className="text-sm text-ink-secondary leading-relaxed">
            Every workflow separates candidate preparation from administrative coordination while
            keeping skill requirements explicit and verifiable.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Student Track */}
          <div className="bg-surface rounded-lg border border-border p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-border">
              <div>
                <h3 className="text-base font-bold text-ink">For Graduating Students</h3>
                <p className="text-xs text-ink-muted mt-0.5">
                  Resume parsing, skill verification, and application tracking
                </p>
              </div>
              <Link
                to={isAuthenticated && user?.role === 'student' ? '/student/dashboard' : '/register'}
                className="text-xs font-semibold text-brand-600 hover:underline inline-flex items-center gap-1"
              >
                <span>{isAuthenticated && user?.role === 'student' ? 'Open Portal' : 'Register'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <ol className="space-y-5">
              {STUDENT_STEPS.map((item) => (
                <li key={item.step} className="flex items-start gap-4">
                  <span className="font-mono text-xs font-semibold text-brand-700 bg-brand-50 border border-brand-200 px-2 py-1 rounded flex-shrink-0">
                    {item.step}
                  </span>
                  <div className="space-y-1">
                    <div className="text-sm font-semibold text-ink">{item.title}</div>
                    <p className="text-xs text-ink-secondary leading-relaxed">{item.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          {/* Placement Officer Track */}
          <div className="bg-surface rounded-lg border border-border p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-border">
              <div>
                <h3 className="text-base font-bold text-ink">For Placement Cell Officers</h3>
                <p className="text-xs text-ink-muted mt-0.5">
                  Drive administration, applicant review, and cohort reporting
                </p>
              </div>
              <Link
                to={isAuthenticated && user?.role === 'admin' ? '/admin/dashboard' : '/login'}
                className="text-xs font-semibold text-brand-600 hover:underline inline-flex items-center gap-1"
              >
                <span>{isAuthenticated && user?.role === 'admin' ? 'Open Console' : 'Officer Login'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <ol className="space-y-5">
              {OFFICER_STEPS.map((item) => (
                <li key={item.step} className="flex items-start gap-4">
                  <span className="font-mono text-xs font-semibold text-ink bg-subtle border border-border px-2 py-1 rounded flex-shrink-0">
                    {item.step}
                  </span>
                  <div className="space-y-1">
                    <div className="text-sm font-semibold text-ink">{item.title}</div>
                    <p className="text-xs text-ink-secondary leading-relaxed">{item.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* Deterministic Formula Notice */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-lg border border-border bg-surface p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-2xl">
            <h3 className="text-sm font-bold text-ink">
              Deterministic Compatibility Methodology
            </h3>
            <p className="text-xs text-ink-secondary leading-relaxed">
              Match percentages reflect exact case-insensitive overlap between verified student
              skills and required competencies listed on each drive:{' '}
              <code className="font-mono bg-subtle px-1.5 py-0.5 rounded text-ink border border-border">
                (matched_required / total_required) × 100
              </code>
              . Compatibility scores aid preparation and do not guarantee shortlisting or offers.
            </p>
          </div>
          <div className="flex items-center gap-3 flex-shrink-0">
            <Link to="/terms">
              <Button variant="outline" size="sm">
                Read Placement Terms
              </Button>
            </Link>
            <Link to="/privacy">
              <Button variant="secondary" size="sm">
                Data Governance
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <JobDetailModal
        job={selectedJob}
        onClose={() => setSelectedJob(null)}
        onApplied={() => loadPreviewJobs()}
      />
    </div>
  );
};
