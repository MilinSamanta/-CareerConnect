import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getJobsApi, getJobByIdApi } from '../../services/api';
import { Job } from '../../types';
import {
  Search,
  MapPin,
  Building2,
  ArrowRight,
  CheckCircle2,
  X,
  Briefcase,
  Calendar,
  SlidersHorizontal,
} from 'lucide-react';
import { PageHeader } from '../../components/ui/PageHeader';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { SkeletonBlock } from '../../components/ui/Skeleton';
import { JobDetailModal } from '../../components/jobs/JobDetailModal';

type SortOption = 'latest' | 'match' | 'deadline';

export const JobBoard: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
  const [selectedLocation, setSelectedLocation] = useState(searchParams.get('location') || '');
  const [selectedType, setSelectedType] = useState(searchParams.get('type') || 'All');
  const [skillFilter, setSkillFilter] = useState(searchParams.get('skill') || '');
  const [sortBy, setSortBy] = useState<SortOption>(
    isAuthenticated && user?.role === 'student' ? 'match' : 'latest'
  );

  const [selectedJob, setSelectedJob] = useState<Job | null>(null);

  const loadJobs = async (opts?: {
    q?: string;
    location?: string;
    type?: string;
    skill?: string;
  }) => {
    setLoading(true);
    setError(null);
    const qVal = opts?.q !== undefined ? opts.q : searchQuery;
    const locVal = opts?.location !== undefined ? opts.location : selectedLocation;
    const typeVal = opts?.type !== undefined ? opts.type : selectedType;
    const skillVal = opts?.skill !== undefined ? opts.skill : skillFilter;

    try {
      const data = await getJobsApi({
        q: qVal.trim() || undefined,
        location: locVal.trim() || undefined,
        job_type: typeVal === 'All' ? undefined : typeVal,
        skill: skillVal.trim() || undefined,
      });
      setJobs(data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to load campus recruitment drives.');
    } finally {
      setLoading(false);
    }
  };

  // Debounced auto-fetch when search/location/type/skill changes
  useEffect(() => {
    const timer = setTimeout(() => {
      loadJobs();
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery, selectedLocation, selectedType, skillFilter, isAuthenticated]);

  // Open deep-linked job if ?jobId= is present
  useEffect(() => {
    const jobIdParam = searchParams.get('jobId');
    if (!jobIdParam) return;
    const parsedId = parseInt(jobIdParam, 10);
    if (Number.isNaN(parsedId)) return;

    const match = jobs.find((j) => j.id === parsedId);
    if (match) {
      setSelectedJob(match);
    } else {
      getJobByIdApi(parsedId)
        .then((j) => setSelectedJob(j))
        .catch(() => {});
    }
  }, [searchParams, jobs.length]);

  const sortedJobs = useMemo(() => {
    const copy = [...jobs];
    if (sortBy === 'match') {
      copy.sort((a, b) => (b.match_percentage ?? -1) - (a.match_percentage ?? -1));
    } else if (sortBy === 'deadline') {
      copy.sort((a, b) => {
        const da = a.deadline ? new Date(a.deadline).getTime() : Number.MAX_SAFE_INTEGER;
        const db = b.deadline ? new Date(b.deadline).getTime() : Number.MAX_SAFE_INTEGER;
        return da - db;
      });
    } else {
      copy.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }
    return copy;
  }, [jobs, sortBy]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedLocation.trim() !== '' ||
    selectedType !== 'All' ||
    skillFilter.trim() !== '';

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedLocation('');
    setSelectedType('All');
    setSkillFilter('');
    setSearchParams({});
  };

  const handleCloseModal = () => {
    setSelectedJob(null);
    if (searchParams.has('jobId')) {
      const next = new URLSearchParams(searchParams);
      next.delete('jobId');
      setSearchParams(next, { replace: true });
    }
  };

  const handleApplied = (jobId: number) => {
    setJobs((prev) => prev.map((j) => (j.id === jobId ? { ...j, has_applied: true } : j)));
    setSelectedJob((prev) => (prev && prev.id === jobId ? { ...prev, has_applied: true } : prev));
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <PageHeader
        eyebrow="Campus Drives"
        title="Recruitment Opportunities"
        description="Browse active campus placements and internships, inspect required competencies, and evaluate your deterministic skill overlap."
        actions={
          <div className="text-xs font-mono text-ink-muted bg-surface border border-border px-3 py-1.5 rounded-md tabular-nums">
            {sortedJobs.length} active drive{sortedJobs.length === 1 ? '' : 's'}
          </div>
        }
      />

      {/* Search & Filter Toolbar */}
      <div className="bg-surface p-4 rounded-lg border border-border space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-4 relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-ink-muted">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              placeholder="Search role, company, or keywords..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm rounded-md border border-border-strong bg-surface text-ink placeholder:text-ink-muted/70 focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
            />
          </div>

          <div className="md:col-span-3 relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-ink-muted">
              <MapPin className="w-4 h-4" />
            </div>
            <input
              type="text"
              placeholder="Location (e.g. Bengaluru, Remote)"
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm rounded-md border border-border-strong bg-surface text-ink placeholder:text-ink-muted/70 focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
            />
          </div>

          <div className="md:col-span-2">
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              aria-label="Filter by job type"
              className="w-full px-3 py-2 text-sm rounded-md border border-border-strong bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
            >
              <option value="All">All Types</option>
              <option value="Full-time">Full-time</option>
              <option value="Internship">Internship</option>
              <option value="Contract">Contract</option>
            </select>
          </div>

          <div className="md:col-span-3 flex items-center gap-2">
            <div className="relative flex-1">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-ink-muted">
                <SlidersHorizontal className="w-3.5 h-3.5" />
              </div>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Sort job drives"
                className="w-full pl-8 pr-3 py-2 text-sm rounded-md border border-border-strong bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
              >
                {isAuthenticated && user?.role === 'student' && (
                  <option value="match">Sort: Best Skill Match</option>
                )}
                <option value="latest">Sort: Latest Posted</option>
                <option value="deadline">Sort: Deadline Soonest</option>
              </select>
            </div>
          </div>
        </div>

        {(hasActiveFilters || skillFilter) && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-ink-muted">Active filters:</span>
              {skillFilter && (
                <Badge tone="brand">
                  Skill: {skillFilter}
                  <button
                    type="button"
                    onClick={() => setSkillFilter('')}
                    className="ml-1 hover:text-brand-900"
                    aria-label="Clear skill filter"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </Badge>
              )}
              {selectedType !== 'All' && <Badge tone="neutral">{selectedType}</Badge>}
              {selectedLocation && <Badge tone="neutral">{selectedLocation}</Badge>}
              {searchQuery && <Badge tone="neutral">“{searchQuery}”</Badge>}
            </div>
            <button
              type="button"
              onClick={clearFilters}
              className="text-brand-600 font-semibold hover:underline"
            >
              Reset all filters
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 flex items-center justify-between gap-4 text-xs text-rose-900">
          <span>{error}</span>
          <Button variant="outline" size="sm" onClick={() => loadJobs()}>
            Retry
          </Button>
        </div>
      )}

      {/* Listings */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[...Array(4)].map((_, i) => (
            <SkeletonBlock key={i} className="h-52 w-full" />
          ))}
        </div>
      ) : sortedJobs.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="w-5 h-5" />}
          title="No placement drives match these filters"
          description="Try broadening your location, job type, or search keywords to see all active campus opportunities."
          action={
            hasActiveFilters ? (
              <Button variant="outline" size="sm" onClick={clearFilters}>
                Clear all filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {sortedJobs.map((job) => (
            <article
              key={job.id}
              className="bg-surface rounded-lg border border-border hover:border-border-strong transition-colors p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-ink leading-snug">{job.title}</h2>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-secondary mt-1">
                      <span className="inline-flex items-center gap-1 font-medium text-ink">
                        <Building2 className="w-3.5 h-3.5 text-ink-muted" />
                        {job.company_name}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-ink-muted" />
                        {job.location}
                      </span>
                    </div>
                  </div>
                  <Badge tone="neutral" className="flex-shrink-0">
                    {job.job_type}
                  </Badge>
                </div>

                <p className="text-xs text-ink-secondary line-clamp-2 leading-relaxed">
                  {job.description}
                </p>

                <div className="flex flex-wrap items-center gap-1.5">
                  {job.required_skills.slice(0, 5).map((skill, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSkillFilter(skill)}
                      title={`Filter by ${skill}`}
                      className="px-2 py-0.5 rounded text-[11px] font-medium bg-canvas border border-border text-ink-secondary hover:border-brand-300 hover:text-brand-700 transition-colors"
                    >
                      {skill}
                    </button>
                  ))}
                  {job.required_skills.length > 5 && (
                    <span className="text-[11px] text-ink-muted px-1">
                      +{job.required_skills.length - 5} more
                    </span>
                  )}
                </div>
              </div>

              <div className="pt-3.5 border-t border-border flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 text-xs">
                  <span className="font-mono font-semibold text-ink tabular-nums">
                    {job.salary_range || 'Competitive'}
                  </span>
                  {job.deadline && (
                    <span className="inline-flex items-center gap-1 text-ink-muted font-mono text-[11px]">
                      <Calendar className="w-3 h-3" />
                      {new Date(job.deadline).toLocaleDateString()}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  {job.match_percentage !== null && job.match_percentage !== undefined && (
                    <span
                      className={`font-mono text-xs font-bold px-2 py-0.5 rounded border tabular-nums ${
                        job.match_percentage >= 75
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : job.match_percentage >= 50
                          ? 'bg-brand-50 text-brand-700 border-brand-200'
                          : 'bg-subtle text-ink-secondary border-border'
                      }`}
                    >
                      {job.match_percentage}% match
                    </span>
                  )}

                  {job.has_applied ? (
                    <Badge tone="success" className="font-semibold">
                      <CheckCircle2 className="w-3 h-3" />
                      Applied
                    </Badge>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedJob(job)}
                      iconRight={<ArrowRight className="w-3.5 h-3.5" />}
                    >
                      Inspect Drive
                    </Button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <JobDetailModal
        job={selectedJob}
        onClose={handleCloseModal}
        onApplied={handleApplied}
      />
    </div>
  );
};
