import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  getSkillGapAnalysisApi,
  getSkillRoadmapsApi,
  getAllLearningProgressApi,
  completeLearningStepApi,
  incompleteLearningStepApi,
} from '../../services/api';
import {
  LearningResource,
  RecommendedSkillRoadmap,
  RoadmapProgressSummary,
  SkillGapAnalysisResponse,
} from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  BookOpen,
  ExternalLink,
  TrendingUp,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Compass,
  Wrench,
  X,
  Check,
  Loader2,
  Play,
  Award,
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
import { SkeletonBlock } from '../../components/ui/Skeleton';

function parseTargetSkills(rawSkillsParam: string | null): string[] {
  if (!rawSkillsParam) return [];
  const seen = new Set<string>();
  const parsed: string[] = [];

  for (const part of rawSkillsParam.split(',')) {
    const clean = part.trim();
    if (!clean || clean.length > 80) continue;
    const norm = clean.toLowerCase();
    if (seen.has(norm)) continue;
    seen.add(norm);
    parsed.push(clean);
  }
  return parsed;
}

function sanitizeHttpsUrl(url?: string | null): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

function getRoadmapKey(roadmap: RecommendedSkillRoadmap): string {
  return (roadmap.roadmap_key || roadmap.skill_name).trim().toLowerCase();
}

function getStepIds(roadmap: RecommendedSkillRoadmap): string[] {
  if (roadmap.step_ids && roadmap.step_ids.length === roadmap.learning_steps.length) {
    return roadmap.step_ids;
  }
  return roadmap.learning_steps.map((_, idx) => `step-${idx + 1}`);
}

interface RoadmapCardProps {
  roadmap: RecommendedSkillRoadmap;
  progress?: RoadmapProgressSummary;
  savingStepKeys: Record<string, boolean>;
  cardError?: string | null;
  onToggleStep: (roadmap: RecommendedSkillRoadmap, stepId: string, markComplete: boolean) => void;
}

const RoadmapCard: React.FC<RoadmapCardProps> = ({
  roadmap,
  progress,
  savingStepKeys,
  cardError,
  onToggleStep,
}) => {
  const safeDocUrl = sanitizeHttpsUrl(roadmap.documentation_url);
  const safeResources = (roadmap.additional_resources || [])
    .map((res) => ({ ...res, safeUrl: sanitizeHttpsUrl(res.url) }))
    .filter((res): res is LearningResource & { safeUrl: string } => Boolean(res.safeUrl));

  const exercises =
    roadmap.practical_exercises && roadmap.practical_exercises.length > 0
      ? roadmap.practical_exercises
      : roadmap.practical_exercise
      ? [roadmap.practical_exercise]
      : [];

  const roadmapKey = getRoadmapKey(roadmap);
  const stepIds = getStepIds(roadmap);
  const completedSet = new Set(progress?.completed_step_ids || []);
  const totalSteps = stepIds.length;
  const completedSteps = stepIds.filter((sid) => completedSet.has(sid)).length;
  const progressPercentage =
    progress && progress.total_steps === totalSteps
      ? progress.progress_percentage
      : totalSteps > 0
      ? Math.round((completedSteps / totalSteps) * 1000) / 10
      : 0;
  const isCompleted = totalSteps > 0 && completedSteps === totalSteps;
  const nextIncompleteStepId =
    progress?.next_incomplete_step_id && !completedSet.has(progress.next_incomplete_step_id)
      ? progress.next_incomplete_step_id
      : stepIds.find((sid) => !completedSet.has(sid)) || null;

  const stepButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const stepContainerRefs = useRef<Record<string, HTMLLIElement | null>>({});
  const [highlightedStepId, setHighlightedStepId] = useState<string | null>(null);
  const highlightTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current !== null) {
        window.clearTimeout(highlightTimerRef.current);
      }
    };
  }, []);

  const handleContinueLearning = () => {
    if (!nextIncompleteStepId) return;
    const containerEl = stepContainerRefs.current[nextIncompleteStepId];
    const buttonEl = stepButtonRefs.current[nextIncompleteStepId];

    if (containerEl) {
      containerEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    if (buttonEl) {
      buttonEl.focus({ preventScroll: true });
    }

    setHighlightedStepId(nextIncompleteStepId);
    if (highlightTimerRef.current !== null) {
      window.clearTimeout(highlightTimerRef.current);
    }
    highlightTimerRef.current = window.setTimeout(() => {
      setHighlightedStepId(null);
    }, 2200);
  };

  return (
    <article className="p-4 sm:p-5 rounded-lg border border-border bg-canvas space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11px] font-semibold text-brand-700">
              #{roadmap.market_demand_rank}
            </span>
            <h3 className="font-bold text-sm text-ink">{roadmap.skill_name}</h3>
            <Badge tone="neutral">{roadmap.category}</Badge>
            {!roadmap.is_curated && (
              <Badge tone="warning">General Track</Badge>
            )}
            {isCompleted && (
              <Badge tone="success">Completed</Badge>
            )}
          </div>
          <p className="text-xs text-ink-secondary leading-relaxed">{roadmap.learning_guide}</p>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <Link
            to={`/jobs?skill=${encodeURIComponent(roadmap.skill_name)}`}
            className="px-2.5 py-1.5 rounded-md text-xs font-medium border border-border-strong bg-surface text-ink-secondary hover:text-ink transition-colors"
          >
            Matching Drives
          </Link>
          {safeDocUrl && (
            <a
              href={safeDocUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-brand-600 text-white hover:bg-brand-700 transition-colors"
            >
              <span>Official Docs</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      </div>

      {/* Persistent Learning Progress Bar & Actions */}
      {totalSteps > 0 && (
        <div className="p-3 rounded-md bg-surface border border-border space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-ink">
                {completedSteps} of {totalSteps} steps completed
              </span>
              <span className="font-mono font-bold text-brand-700 tabular-nums">
                {progressPercentage}%
              </span>
            </div>

            {!isCompleted && nextIncompleteStepId && (
              <button
                type="button"
                onClick={handleContinueLearning}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold text-brand-700 bg-brand-50 border border-brand-200 hover:bg-brand-100 transition-colors"
              >
                <Play className="w-3 h-3" />
                <span>Continue Learning</span>
              </button>
            )}
          </div>

          <div
            role="progressbar"
            aria-label={`${roadmap.skill_name} learning progress`}
            aria-valuenow={progressPercentage}
            aria-valuemin={0}
            aria-valuemax={100}
            className="w-full h-2 rounded-full bg-subtle overflow-hidden"
          >
            <div
              className={`h-full transition-all duration-300 rounded-full ${
                isCompleted ? 'bg-emerald-600' : 'bg-brand-600'
              }`}
              style={{ width: `${Math.min(100, Math.max(0, progressPercentage))}%` }}
            />
          </div>

          {isCompleted && (
            <div className="flex items-center gap-2 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded px-2.5 py-1.5">
              <Award className="w-4 h-4 text-emerald-700 flex-shrink-0" />
              <span>
                Roadmap completed! You finished all {totalSteps} steps for {roadmap.skill_name}.
              </span>
            </div>
          )}

          {cardError && (
            <div
              role="alert"
              className="flex items-center gap-2 text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded px-2.5 py-1.5"
            >
              <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
              <span>{cardError}</span>
            </div>
          )}
        </div>
      )}

      {roadmap.learning_steps.length > 0 && (
        <ol className="space-y-1.5 pt-2 border-t border-border text-xs text-ink-secondary">
          {roadmap.learning_steps.map((step, idx) => {
            const stepId = stepIds[idx];
            const isDone = completedSet.has(stepId);
            const isSaving = Boolean(savingStepKeys[`${roadmapKey}:${stepId}`]);
            const isNext = !isCompleted && nextIncompleteStepId === stepId;
            const isHighlighted = highlightedStepId === stepId;

            return (
              <li
                key={stepId}
                ref={(el) => {
                  stepContainerRefs.current[stepId] = el;
                }}
                className={`flex items-start gap-2.5 p-1.5 rounded-md transition-colors ${
                  isHighlighted
                    ? 'bg-brand-50 ring-2 ring-brand-400'
                    : isDone
                    ? 'bg-emerald-50/40'
                    : 'hover:bg-surface/80'
                }`}
              >
                <button
                  ref={(el) => {
                    stepButtonRefs.current[stepId] = el;
                  }}
                  type="button"
                  role="checkbox"
                  aria-checked={isDone}
                  aria-label={`Mark step ${idx + 1} for ${roadmap.skill_name} as ${
                    isDone ? 'incomplete' : 'complete'
                  }`}
                  disabled={isSaving}
                  onClick={() => onToggleStep(roadmap, stepId, !isDone)}
                  className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center flex-shrink-0 transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500 ${
                    isDone
                      ? 'bg-emerald-600 border-emerald-600 text-white hover:bg-emerald-700'
                      : 'bg-surface border-border-strong hover:border-brand-600'
                  } ${isSaving ? 'opacity-60 cursor-wait' : 'cursor-pointer'}`}
                >
                  {isSaving ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : isDone ? (
                    <Check className="w-3 h-3 stroke-[3]" />
                  ) : null}
                </button>

                <div className="flex-1 min-w-0 leading-relaxed">
                  <span className="font-mono text-[11px] font-semibold text-brand-700 mr-1.5">
                    {idx + 1}.
                  </span>
                  <span className={isDone ? 'line-through text-ink-muted' : 'text-ink-secondary'}>
                    {step}
                  </span>
                  {isNext && completedSteps > 0 && (
                    <span className="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-brand-50 text-brand-700 border border-brand-200">
                      Next step
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {safeResources.length > 0 && (
        <div className="pt-2 border-t border-border space-y-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted block">
            Curated References
          </span>
          <div className="flex flex-wrap gap-1.5">
            {safeResources.map((res, idx) => (
              <a
                key={idx}
                href={res.safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-surface border border-border text-[11px] text-brand-700 hover:border-brand-300 hover:underline transition-colors"
                title={`${res.source}: ${res.title}`}
              >
                <span className="font-semibold">{res.source}:</span>
                <span>{res.title}</span>
                <ExternalLink className="w-2.5 h-2.5 flex-shrink-0" />
              </a>
            ))}
          </div>
        </div>
      )}

      {exercises.length > 0 && (
        <div className="p-3 rounded-md bg-surface border border-border text-xs flex items-start gap-2">
          <Wrench className="w-3.5 h-3.5 text-brand-600 flex-shrink-0 mt-0.5" />
          <div className="space-y-1.5">
            <span className="font-semibold text-ink block">
              {exercises.length > 1 ? 'Practice Exercises & Expected Outcomes' : 'Practice Exercise'}
            </span>
            {exercises.length === 1 ? (
              <p className="text-ink-secondary leading-relaxed">{exercises[0]}</p>
            ) : (
              <ul className="space-y-1 list-disc pl-4 text-ink-secondary">
                {exercises.map((item, idx) => (
                  <li key={idx} className="leading-relaxed">
                    {item}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </article>
  );
};

export const SkillGapAnalysis: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawSkillsParam = searchParams.get('skills');
  const rawJobTitle = searchParams.get('jobTitle')?.trim() || '';

  const targetSkills = useMemo(() => parseTargetSkills(rawSkillsParam), [rawSkillsParam]);
  const hasSkillsParam = rawSkillsParam !== null;

  const [data, setData] = useState<SkillGapAnalysisResponse | null>(null);
  const [jobRoadmaps, setJobRoadmaps] = useState<RecommendedSkillRoadmap[]>([]);
  const [progressByKey, setProgressByKey] = useState<Record<string, RoadmapProgressSummary>>({});
  const [savingStepKeys, setSavingStepKeys] = useState<Record<string, boolean>>({});
  const [cardErrors, setCardErrors] = useState<Record<string, string | null>>({});
  const [progressSyncError, setProgressSyncError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const syncProgressOnly = async () => {
    setProgressSyncError(null);
    try {
      const progressRes = await getAllLearningProgressApi();
      const mapped: Record<string, RoadmapProgressSummary> = {};
      for (const item of progressRes.items) {
        mapped[item.roadmap_key] = item;
      }
      setProgressByKey(mapped);
    } catch (err: any) {
      setProgressSyncError(
        err.response?.data?.detail || 'Could not sync saved learning progress from server.'
      );
    }
  };

  const loadData = async () => {
    setLoading(true);
    setError(null);
    setProgressSyncError(null);
    try {
      const [gapRes, targetedRes, progressResult] = await Promise.all([
        getSkillGapAnalysisApi(),
        targetSkills.length > 0 ? getSkillRoadmapsApi(targetSkills) : Promise.resolve([]),
        getAllLearningProgressApi()
          .then((res) => ({ ok: true as const, res }))
          .catch((err) => ({ ok: false as const, err })),
      ]);

      setData(gapRes);
      setJobRoadmaps(targetedRes);

      if (progressResult.ok) {
        const mapped: Record<string, RoadmapProgressSummary> = {};
        for (const item of progressResult.res.items) {
          mapped[item.roadmap_key] = item;
        }
        setProgressByKey(mapped);
      } else {
        setProgressSyncError(
          progressResult.err?.response?.data?.detail ||
            'Could not load saved learning progress. You can retry syncing below.'
        );
      }
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to compute skill gap diagnostic.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [rawSkillsParam, user?.id]);

  const handleToggleStep = async (
    roadmap: RecommendedSkillRoadmap,
    stepId: string,
    markComplete: boolean
  ) => {
    const roadmapKey = getRoadmapKey(roadmap);
    const stepLockKey = `${roadmapKey}:${stepId}`;
    setSavingStepKeys((prev) => ({ ...prev, [stepLockKey]: true }));
    setCardErrors((prev) => ({ ...prev, [roadmapKey]: null }));

    try {
      const updated = markComplete
        ? await completeLearningStepApi(roadmap.skill_name, stepId)
        : await incompleteLearningStepApi(roadmap.skill_name, stepId);

      setProgressByKey((prev) => ({
        ...prev,
        [updated.roadmap_key]: updated,
      }));
    } catch (err: any) {
      const msg =
        err.response?.data?.detail || 'Unable to save step progress. Please check your connection.';
      setCardErrors((prev) => ({ ...prev, [roadmapKey]: msg }));
      showToast(msg, 'error');
    } finally {
      setSavingStepKeys((prev) => {
        const next = { ...prev };
        delete next[stepLockKey];
        return next;
      });
    }
  };

  const clearTargetedFilter = () => {
    setSearchParams({}, { replace: true });
    setJobRoadmaps([]);
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <SkeletonBlock className="h-20 w-full" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <SkeletonBlock className="h-44" />
          <SkeletonBlock className="h-44" />
          <SkeletonBlock className="h-44" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <SkeletonBlock className="h-72" />
          <SkeletonBlock className="h-72" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="p-5 rounded-lg bg-rose-50 border border-rose-200 flex items-center justify-between gap-4 text-sm text-rose-900">
          <span>{error || 'Unable to retrieve skill gap diagnostic.'}</span>
          <Button variant="outline" size="sm" onClick={loadData}>
            Retry
          </Button>
        </div>
      </div>
    );
  }

  const chartData = data.market_in_demand_skills.slice(0, 8).map((s) => ({
    name: s.skill_name,
    jobs: s.frequency_count,
    percentage: s.percentage_of_jobs,
  }));

  const verifiedSet = new Set(data.student_verified_skills.map((s) => s.trim().toLowerCase()));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <PageHeader
        eyebrow="Skill Readiness"
        title="Campus Skill Gap Diagnostic & Learning Roadmaps"
        description="Compares your verified profile skills against active campus drive requirements and tracks your step-by-step preparation."
        actions={
          <Link to="/student/profile">
            <Button variant="outline" size="sm" iconRight={<ArrowRight className="w-3.5 h-3.5" />}>
              Update Skills
            </Button>
          </Link>
        }
      />

      {progressSyncError && (
        <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-900">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-700 flex-shrink-0" />
            <span>{progressSyncError}</span>
          </div>
          <Button variant="outline" size="sm" onClick={syncProgressOnly}>
            Retry Sync
          </Button>
        </div>
      )}

      {/* Job-Specific Missing Skills Roadmap Section */}
      {hasSkillsParam && targetSkills.length === 0 && (
        <div className="p-4 rounded-lg bg-surface border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-ink-secondary">
          <span>
            No valid skill parameters were provided in the URL. Showing your campus-wide skill gap diagnostic below.
          </span>
          <button
            type="button"
            onClick={clearTargetedFilter}
            className="text-brand-600 font-semibold hover:underline whitespace-nowrap"
          >
            Clear URL parameters
          </button>
        </div>
      )}

      {targetSkills.length > 0 && (
        <section
          aria-label="Job-specific learning roadmap"
          className="bg-surface p-6 rounded-lg border border-brand-200 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-600">
                <Compass className="w-4 h-4" />
                <span>Targeted Job Preparation Roadmap</span>
              </div>
              <h2 className="text-lg font-bold text-ink">
                {rawJobTitle ? `Missing Skills for ${rawJobTitle}` : 'Missing Skills Learning Roadmap'}
              </h2>
              <p className="text-xs text-ink-muted">
                Showing {jobRoadmaps.length} targeted roadmap{jobRoadmaps.length === 1 ? '' : 's'} for:{' '}
                <span className="font-medium text-ink">{targetSkills.join(', ')}</span>
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={clearTargetedFilter}
              iconLeft={<X className="w-3.5 h-3.5" />}
            >
              Show All Campus Gaps
            </Button>
          </div>

          {jobRoadmaps.length === 0 ? (
            <div className="py-8 text-center text-xs text-ink-muted">
              No roadmaps available for the requested skills.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {jobRoadmaps.map((roadmap, idx) => {
                const roadmapKey = getRoadmapKey(roadmap);
                return (
                  <RoadmapCard
                    key={`${roadmapKey}-${idx}`}
                    roadmap={roadmap}
                    progress={progressByKey[roadmapKey]}
                    savingStepKeys={savingStepKeys}
                    cardError={cardErrors[roadmapKey]}
                    onToggleStep={handleToggleStep}
                  />
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Top Diagnostic Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-surface p-5 rounded-lg border border-border space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Verified Profile Skills
            </span>
            <Badge tone="brand" className="font-mono">
              {data.student_verified_skills.length}
            </Badge>
          </div>
          <div className="flex flex-wrap gap-1.5 max-h-44 overflow-y-auto">
            {data.student_verified_skills.length === 0 ? (
              <p className="text-xs text-ink-muted">
                No skills registered yet. Add skills in your profile or import from your PDF resume.
              </p>
            ) : (
              data.student_verified_skills.map((s, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-canvas text-ink border border-border"
                >
                  <CheckCircle2 className="w-3 h-3 text-emerald-700" />
                  {s}
                </span>
              ))
            )}
          </div>
        </div>

        <div className="bg-surface p-5 rounded-lg border border-border space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Missing In-Demand Skills
            </span>
            <Badge tone={data.missing_critical_skills.length > 0 ? 'danger' : 'success'} className="font-mono">
              {data.missing_critical_skills.length}
            </Badge>
          </div>
          <div className="flex flex-wrap gap-1.5 max-h-44 overflow-y-auto">
            {data.missing_critical_skills.length === 0 ? (
              <p className="text-xs text-emerald-700 font-medium">
                Your profile covers all required competencies across current active drives.
              </p>
            ) : (
              data.missing_critical_skills.map((s, idx) => (
                <Link
                  key={idx}
                  to={`/jobs?skill=${encodeURIComponent(s)}`}
                  title={`Browse drives requiring ${s}`}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-rose-50 text-rose-800 border border-rose-200 hover:bg-rose-100 transition-colors"
                >
                  <AlertCircle className="w-3 h-3" />
                  {s}
                </Link>
              ))
            )}
          </div>
          {data.missing_critical_skills.length > 0 && (
            <p className="text-[11px] text-ink-muted">
              Click any missing skill to inspect campus drives that require it.
            </p>
          )}
        </div>

        <div className="bg-surface p-5 rounded-lg border border-border space-y-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted block">
            How Gaps Are Computed
          </span>
          <p className="text-xs text-ink-secondary leading-relaxed">
            CareerConnect aggregates every required skill across active campus postings, ranks
            them by drive frequency, and compares that demand against your verified skill inventory.
            Curated tracks link directly to official project documentation and save step progress to your account.
          </p>
        </div>
      </div>

      {/* Market Demand & Global Recommended Tracks */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Chart */}
        <div className="lg:col-span-6 bg-surface p-6 rounded-lg border border-border space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-ink flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-brand-600" />
              <span>Campus Market Skill Demand</span>
            </h2>
            <span className="text-xs text-ink-muted">Required drives count</span>
          </div>

          {chartData.length === 0 ? (
            <div className="py-16 text-center text-xs text-ink-muted">
              No active job skill requirements available to chart.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 12, left: -20, bottom: 24 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E4E1D8" />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: '#4A525D' }}
                    angle={-20}
                    textAnchor="end"
                    interval={0}
                  />
                  <YAxis tick={{ fontSize: 11, fill: '#717985' }} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      fontSize: '12px',
                      borderRadius: '6px',
                      border: '1px solid #E4E1D8',
                    }}
                  />
                  <Bar dataKey="jobs" name="Drives Requiring Skill" fill="#1B3B5A" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {data.market_in_demand_skills.length > 0 && (
            <div className="pt-4 border-t border-border space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Demand Breakdown
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {data.market_in_demand_skills.slice(0, 6).map((item, idx) => {
                  const hasSkill = verifiedSet.has(item.skill_name.trim().toLowerCase());
                  return (
                    <div
                      key={idx}
                      className="px-3 py-2 rounded-md bg-canvas border border-border flex items-center justify-between text-xs"
                    >
                      <span className="font-medium text-ink">{item.skill_name}</span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-ink-muted tabular-nums">
                          {item.percentage_of_jobs}%
                        </span>
                        <span
                          className={`w-2 h-2 rounded-full ${
                            hasSkill ? 'bg-emerald-600' : 'bg-rose-500'
                          }`}
                          title={hasSkill ? 'Covered in profile' : 'Missing from profile'}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Global Recommended Learning Tracks */}
        <div className="lg:col-span-6 bg-surface p-6 rounded-lg border border-border space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-ink flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-brand-600" />
              <span>Campus-Wide Recommended Tracks</span>
            </h2>
            <span className="text-xs text-ink-muted">Persistent progress saved</span>
          </div>

          {data.recommended_roadmaps.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-700 mx-auto" />
              <p className="text-sm font-semibold text-ink">No critical gaps detected</p>
              <p className="text-xs text-ink-muted">
                Your verified profile covers all required skills for active campus drives.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {data.recommended_roadmaps.map((roadmap, idx) => {
                const roadmapKey = getRoadmapKey(roadmap);
                return (
                  <RoadmapCard
                    key={`${roadmapKey}-${idx}`}
                    roadmap={roadmap}
                    progress={progressByKey[roadmapKey]}
                    savingStepKeys={savingStepKeys}
                    cardError={cardErrors[roadmapKey]}
                    onToggleStep={handleToggleStep}
                  />
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
