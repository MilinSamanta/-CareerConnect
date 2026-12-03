import React, { useState, useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getSkillGapAnalysisApi, getSkillRoadmapsApi } from '../../services/api';
import { LearningResource, RecommendedSkillRoadmap, SkillGapAnalysisResponse } from '../../types';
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

const RoadmapCard: React.FC<{ roadmap: RecommendedSkillRoadmap }> = ({ roadmap }) => {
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

      {roadmap.learning_steps.length > 0 && (
        <ol className="space-y-1.5 pt-2 border-t border-border text-xs text-ink-secondary">
          {roadmap.learning_steps.map((step, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <span className="font-mono text-[11px] font-semibold text-brand-700 mt-0.5">
                {idx + 1}.
              </span>
              <span className="leading-relaxed">{step}</span>
            </li>
          ))}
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
  const [searchParams, setSearchParams] = useSearchParams();
  const rawSkillsParam = searchParams.get('skills');
  const rawJobTitle = searchParams.get('jobTitle')?.trim() || '';

  const targetSkills = useMemo(() => parseTargetSkills(rawSkillsParam), [rawSkillsParam]);
  const hasSkillsParam = rawSkillsParam !== null;

  const [data, setData] = useState<SkillGapAnalysisResponse | null>(null);
  const [jobRoadmaps, setJobRoadmaps] = useState<RecommendedSkillRoadmap[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [gapRes, targetedRes] = await Promise.all([
        getSkillGapAnalysisApi(),
        targetSkills.length > 0 ? getSkillRoadmapsApi(targetSkills) : Promise.resolve([]),
      ]);
      setData(gapRes);
      setJobRoadmaps(targetedRes);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to compute skill gap diagnostic.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [rawSkillsParam]);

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
        description="Compares your verified profile skills against active campus drive requirements and provides structured study tracks."
        actions={
          <Link to="/student/profile">
            <Button variant="outline" size="sm" iconRight={<ArrowRight className="w-3.5 h-3.5" />}>
              Update Skills
            </Button>
          </Link>
        }
      />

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
              {jobRoadmaps.map((roadmap, idx) => (
                <RoadmapCard key={`${roadmap.skill_name}-${idx}`} roadmap={roadmap} />
              ))}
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
            Curated tracks link directly to official project documentation.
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
            <span className="text-xs text-ink-muted">Official documentation</span>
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
              {data.recommended_roadmaps.map((roadmap, idx) => (
                <RoadmapCard key={`${roadmap.skill_name}-${idx}`} roadmap={roadmap} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
