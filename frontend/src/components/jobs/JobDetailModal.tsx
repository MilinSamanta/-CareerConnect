import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Building2,
  MapPin,
  Calendar,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ArrowRight,
  GraduationCap,
  Briefcase,
} from 'lucide-react';
import { Job, MatchResult } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { applyToJobApi, getJobMatchDetailsApi } from '../../services/api';
import { Modal } from '../ui/Modal';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

interface JobDetailModalProps {
  job: Job | null;
  onClose: () => void;
  onApplied?: (jobId: number) => void;
}

export const JobDetailModal: React.FC<JobDetailModalProps> = ({ job, onClose, onApplied }) => {
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [matchDetails, setMatchDetails] = useState<MatchResult | null>(null);
  const [loadingMatch, setLoadingMatch] = useState(false);
  const [applying, setApplying] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [appliedSuccess, setAppliedSuccess] = useState(false);

  useEffect(() => {
    setLocalError(null);
    setAppliedSuccess(false);
    setMatchDetails(null);

    if (job && isAuthenticated && user?.role === 'student') {
      setLoadingMatch(true);
      getJobMatchDetailsApi(job.id)
        .then((res) => setMatchDetails(res))
        .catch(() => setMatchDetails(null))
        .finally(() => setLoadingMatch(false));
    }
  }, [job?.id, isAuthenticated, user?.role]);

  if (!job) return null;

  const isApplied = job.has_applied || appliedSuccess;

  const handleApply = async () => {
    setApplying(true);
    setLocalError(null);
    try {
      await applyToJobApi(job.id);
      setAppliedSuccess(true);
      showToast(`Application submitted to ${job.company_name}.`, 'success');
      onApplied?.(job.id);
    } catch (err: any) {
      const msg = err.response?.data?.detail || 'Could not submit application.';
      setLocalError(msg);
    } finally {
      setApplying(false);
    }
  };

  const handleViewRoadmaps = () => {
    if (!matchDetails || matchDetails.missing_skills.length === 0) return;
    const params = new URLSearchParams({
      skills: matchDetails.missing_skills.join(','),
      jobTitle: job.title,
    });
    navigate(`/student/skill-gaps?${params.toString()}`);
  };

  return (
    <Modal open={!!job} onClose={onClose} maxWidthClass="max-w-2xl">
      <div className="space-y-6">
        {/* Top Job Header */}
        <div className="space-y-3 pb-5 border-b border-border">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="brand">{job.job_type}</Badge>
            {job.deadline && (
              <span className="inline-flex items-center gap-1 text-xs text-ink-muted font-mono">
                <Calendar className="w-3.5 h-3.5" />
                Closes {new Date(job.deadline).toLocaleDateString()}
              </span>
            )}
          </div>

          <div>
            <h2 className="text-xl font-bold text-ink tracking-tight">{job.title}</h2>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-secondary mt-1.5">
              <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                <Building2 className="w-4 h-4 text-ink-muted" />
                {job.company_name}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-ink-muted" />
                {job.location}
              </span>
              <span className="font-mono text-xs font-semibold text-ink bg-subtle px-2 py-0.5 rounded border border-border">
                {job.salary_range || 'Compensation Disclosed in Drive'}
              </span>
            </div>
          </div>
        </div>

        {/* Inline Feedback */}
        {localError && (
          <div className="p-3.5 rounded-md bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-900">
            <AlertCircle className="w-4 h-4 text-rose-700 flex-shrink-0 mt-0.5" />
            <span>{localError}</span>
          </div>
        )}

        {appliedSuccess && (
          <div className="p-3.5 rounded-md bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3 text-xs text-emerald-900">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 flex-shrink-0" />
              <span className="font-medium">Your application is registered and visible in your tracker.</span>
            </div>
            <Link
              to="/student/applications"
              onClick={onClose}
              className="font-semibold underline whitespace-nowrap hover:text-emerald-950"
            >
              Track Status
            </Link>
          </div>
        )}

        {/* Deterministic Match Breakdown for Students */}
        {isAuthenticated && user?.role === 'student' && (
          <div className="p-4 rounded-lg bg-canvas border border-border space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                  Skill Compatibility Breakdown
                </h3>
              </div>
              {matchDetails && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-ink-muted font-mono">{matchDetails.coverage_ratio}</span>
                  <span className="font-mono font-bold text-sm text-brand-700 bg-surface px-2.5 py-0.5 rounded border border-brand-200 tabular-nums">
                    {matchDetails.match_percentage}%
                  </span>
                </div>
              )}
            </div>

            {loadingMatch ? (
              <p className="text-xs text-ink-muted">Evaluating skill inventory against job requirements...</p>
            ) : matchDetails ? (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 rounded-md bg-surface border border-border space-y-2">
                    <span className="font-semibold text-ink block">
                      Matched Skills ({matchDetails.matching_skills.length})
                    </span>
                    {matchDetails.matching_skills.length === 0 ? (
                      <p className="text-ink-muted">No required skills matched yet.</p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {matchDetails.matching_skills.map((s, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-medium"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            {s}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="p-3 rounded-md bg-surface border border-border space-y-2">
                    <span className="font-semibold text-ink block">
                      Missing Required ({matchDetails.missing_skills.length})
                    </span>
                    {matchDetails.missing_skills.length === 0 ? (
                      <p className="text-emerald-700 font-medium">All required skills verified in profile.</p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {matchDetails.missing_skills.map((s, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-50 text-rose-800 border border-rose-200 font-medium"
                          >
                            <XCircle className="w-3 h-3" />
                            {s}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 text-[11px] text-ink-muted">
                  <span>{matchDetails.disclaimer}</span>
                  {matchDetails.missing_skills.length > 0 && (
                    <button
                      type="button"
                      onClick={handleViewRoadmaps}
                      className="text-brand-600 font-semibold hover:underline inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      <span>View Learning Roadmaps</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            ) : null}
          </div>
        )}

        {/* Role Description */}
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-ink">Role Description & Responsibilities</h3>
          <p className="text-sm text-ink-secondary leading-relaxed whitespace-pre-line">{job.description}</p>
        </div>

        {/* Eligibility Metadata */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-lg bg-subtle/60 border border-border text-sm">
          <div className="space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted flex items-center gap-1.5">
              <GraduationCap className="w-3.5 h-3.5" /> Minimum Qualification
            </span>
            <p className="font-medium text-ink">{job.minimum_qualification || 'B.Tech / B.E. / MCA'}</p>
          </div>
          <div className="space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted flex items-center gap-1.5">
              <Briefcase className="w-3.5 h-3.5" /> Experience Eligibility
            </span>
            <p className="font-medium text-ink">{job.experience_required || 'Entry Level / Fresher'}</p>
          </div>
        </div>

        {/* Required & Preferred Skills */}
        <div className="space-y-4">
          {job.required_skills.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Required Technical Competencies
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {job.required_skills.map((skill, idx) => (
                  <Badge key={idx} tone="neutral">
                    {skill}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {job.preferred_skills.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Preferred Additional Competencies
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {job.preferred_skills.map((skill, idx) => (
                  <span
                    key={idx}
                    className="px-2 py-0.5 rounded text-xs bg-surface text-ink-secondary border border-border"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="pt-4 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span className="text-xs text-ink-muted font-mono">
            {job.applications_count} candidate{job.applications_count === 1 ? '' : 's'} applied
          </span>

          <div className="flex items-center gap-2.5 justify-end">
            <Button variant="outline" size="sm" onClick={onClose}>
              Close
            </Button>

            {isAuthenticated && user?.role === 'student' ? (
              isApplied ? (
                <Badge tone="success" className="px-3 py-1.5 text-xs font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Application Submitted
                </Badge>
              ) : (
                <Button variant="primary" size="sm" loading={applying} onClick={handleApply}>
                  Submit Application
                </Button>
              )
            ) : !isAuthenticated ? (
              <Link to="/login" onClick={onClose}>
                <Button variant="primary" size="sm" iconRight={<ArrowRight className="w-3.5 h-3.5" />}>
                  Sign in to Apply
                </Button>
              </Link>
            ) : null}
          </div>
        </div>
      </div>
    </Modal>
  );
};
