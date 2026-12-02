import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getSkillGapAnalysisApi } from '../../services/api';
import { SkillGapAnalysisResponse } from '../../types';
import { BookOpen, ExternalLink, TrendingUp, CheckCircle2, AlertCircle, ArrowRight } from 'lucide-react';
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

export const SkillGapAnalysis: React.FC = () => {
  const [data, setData] = useState<SkillGapAnalysisResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadGapAnalysis = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getSkillGapAnalysisApi();
      setData(res);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to compute skill gap diagnostic.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGapAnalysis();
  }, []);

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
          <Button variant="outline" size="sm" onClick={loadGapAnalysis}>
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
        title="Campus Skill Gap Diagnostic"
        description="Compares your verified profile skills against aggregated requirements from every active campus recruitment drive."
        actions={
          <Link to="/student/profile">
            <Button variant="outline" size="sm" iconRight={<ArrowRight className="w-3.5 h-3.5" />}>
              Update Skills
            </Button>
          </Link>
        }
      />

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
            Recommended guides link directly to official technical documentation.
          </p>
        </div>
      </div>

      {/* Market Demand & Documentation Roadmaps */}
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

          {/* Coverage breakdown list */}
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

        {/* Curated Documentation Roadmaps */}
        <div className="lg:col-span-6 bg-surface p-6 rounded-lg border border-border space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-ink flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-brand-600" />
              <span>Recommended Learning Tracks</span>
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
                <div
                  key={idx}
                  className="p-4 rounded-lg border border-border bg-canvas flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] font-semibold text-brand-700">
                        #{roadmap.market_demand_rank}
                      </span>
                      <span className="font-bold text-sm text-ink">{roadmap.skill_name}</span>
                      <Badge tone="neutral">{roadmap.category}</Badge>
                    </div>
                    <p className="text-xs text-ink-secondary leading-relaxed">
                      {roadmap.learning_guide}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    <Link
                      to={`/jobs?skill=${encodeURIComponent(roadmap.skill_name)}`}
                      className="px-2.5 py-1.5 rounded-md text-xs font-medium border border-border-strong bg-surface text-ink-secondary hover:text-ink transition-colors"
                    >
                      Matching Drives
                    </Link>
                    <a
                      href={roadmap.documentation_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-brand-600 text-white hover:bg-brand-700 transition-colors"
                    >
                      <span>Docs</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
