import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getJobsApi, applyToJobApi, getJobMatchDetailsApi } from '../../services/api';
import { Job, MatchResult } from '../../types';
import { 
  Search, 
  MapPin, 
  Building, 
  Filter, 
  CheckCircle2, 
  ArrowRight, 
  X,
  Check
} from 'lucide-react';

export const JobBoard: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState('All');
  const [selectedLocation, setSelectedLocation] = useState('');

  // Modal State
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [matchDetails, setMatchDetails] = useState<MatchResult | null>(null);
  const [loadingMatch, setLoadingMatch] = useState(false);
  const [applying, setApplying] = useState(false);
  const [applySuccess, setApplySuccess] = useState<string | null>(null);

  useEffect(() => {
    loadJobs();
  }, [selectedType]);

  const loadJobs = async () => {
    setLoading(true);
    setError(null);
    try {
      const typeParam = selectedType === 'All' ? undefined : selectedType;
      const data = await getJobsApi({
        q: searchQuery.trim() || undefined,
        location: selectedLocation.trim() || undefined,
        job_type: typeParam,
      });
      setJobs(data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to load recruitment drives.');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadJobs();
  };

  const handleOpenJobModal = async (job: Job) => {
    setSelectedJob(job);
    setApplySuccess(null);
    if (isAuthenticated && user?.role === 'student') {
      setLoadingMatch(true);
      try {
        const details = await getJobMatchDetailsApi(job.id);
        setMatchDetails(details);
      } catch {
        setMatchDetails(null);
      } finally {
        setLoadingMatch(false);
      }
    }
  };

  const handleApply = async () => {
    if (!selectedJob) return;
    setApplying(true);
    setError(null);
    try {
      await applyToJobApi(selectedJob.id);
      setApplySuccess('Application successfully registered for this recruitment drive.');
      // Refresh job list to reflect applied status
      await loadJobs();
      setSelectedJob((prev) => (prev ? { ...prev, has_applied: true } : null));
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Could not submit application.');
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Campus Recruitment Opportunities
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Explore approved placement drives, inspect requirements, and evaluate transparent skill compatibility
        </p>
      </div>

      {/* Filter / Search Bar */}
      <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm space-y-3">
        <form onSubmit={handleSearch} className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-4 relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              placeholder="Search role, company, or skills..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-md border border-slate-300 focus:outline-none focus:ring-1 focus:ring-slate-900 transition-colors"
            />
          </div>

          <div className="sm:col-span-3">
            <input
              type="text"
              placeholder="Filter location (e.g. Bengaluru)..."
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-md border border-slate-300 focus:outline-none focus:ring-1 focus:ring-slate-900 transition-colors"
            />
          </div>

          <div className="sm:col-span-3">
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-md border border-slate-300 bg-white focus:outline-none focus:ring-1 focus:ring-slate-900 transition-colors"
            >
              <option value="All">All Job Types</option>
              <option value="Full-time">Full-time</option>
              <option value="Internship">Internship</option>
              <option value="Contract">Contract</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              className="w-full py-2 px-4 rounded-md text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 transition-colors flex items-center justify-center gap-1.5"
            >
              <Filter className="w-3.5 h-3.5" />
              <span>Filter Postings</span>
            </button>
          </div>
        </form>
      </div>

      {error && (
        <div className="p-4 rounded-md bg-rose-50 border border-rose-200 text-xs text-rose-800">
          {error}
        </div>
      )}

      {/* Job Cards Grid */}
      {loading ? (
        <div className="py-16 text-center">
          <div className="inline-block w-8 h-8 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
          <p className="mt-3 text-xs text-slate-500 font-medium">Loading opportunities...</p>
        </div>
      ) : jobs.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-lg border border-slate-200 text-xs text-slate-500">
          No job drives match your current search criteria.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {jobs.map((job) => (
            <div
              key={job.id}
              onClick={() => handleOpenJobModal(job)}
              className="bg-white p-5 rounded-lg border border-slate-200 shadow-sm hover:border-slate-300 transition-colors flex flex-col justify-between cursor-pointer space-y-4"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm leading-snug">{job.title}</h3>
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-1 font-medium">
                      <Building className="w-3.5 h-3.5 text-slate-400" />
                      <span>{job.company_name}</span>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                    {job.job_type}
                  </span>
                </div>

                <div className="flex items-center space-x-3 text-xs text-slate-500">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" /> {job.location}
                  </span>
                  <span>•</span>
                  <span className="font-mono text-slate-700">{job.salary_range || 'Competitive'}</span>
                </div>

                <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                  {job.description}
                </p>

                <div className="pt-2 flex flex-wrap gap-1.5">
                  {job.required_skills.slice(0, 4).map((s, idx) => (
                    <span key={idx} className="px-2 py-0.5 rounded text-[11px] bg-slate-50 border border-slate-200 text-slate-700 font-medium">
                      {s}
                    </span>
                  ))}
                  {job.required_skills.length > 4 && (
                    <span className="px-1.5 py-0.5 rounded text-[10px] text-slate-400 font-medium">
                      +{job.required_skills.length - 4} more
                    </span>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                {job.match_percentage !== null && job.match_percentage !== undefined ? (
                  <span className="font-mono font-bold text-slate-900 bg-slate-50 px-2 py-1 rounded border border-slate-200">
                    {job.match_percentage}% Skill Overlap
                  </span>
                ) : (
                  <span className="text-[11px] text-slate-400">Sign in to view match score</span>
                )}

                {job.has_applied ? (
                  <span className="inline-flex items-center text-xs font-semibold text-emerald-700">
                    <Check className="w-3.5 h-3.5 mr-1" /> Applied
                  </span>
                ) : (
                  <span className="inline-flex items-center font-semibold text-slate-900 group-hover:underline">
                    View Details <ArrowRight className="w-3.5 h-3.5 ml-1" />
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Job Details Inspection Modal */}
      {selectedJob && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white max-w-2xl w-full rounded-lg border border-slate-200 shadow-xl p-6 space-y-6 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-start justify-between pb-4 border-b border-slate-100">
              <div className="space-y-1">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-700 border border-slate-200">
                  {selectedJob.job_type}
                </span>
                <h2 className="text-xl font-bold text-slate-900">{selectedJob.title}</h2>
                <div className="flex items-center space-x-3 text-xs text-slate-500">
                  <span className="font-medium text-slate-800">{selectedJob.company_name}</span>
                  <span>•</span>
                  <span>{selectedJob.location}</span>
                  <span>•</span>
                  <span className="font-mono">{selectedJob.salary_range || 'Competitive'}</span>
                </div>
              </div>
              <button
                onClick={() => setSelectedJob(null)}
                className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {applySuccess && (
              <div className="p-3.5 rounded-md bg-emerald-50 border border-emerald-200 flex items-center space-x-2 text-xs text-emerald-800">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>{applySuccess}</span>
              </div>
            )}

            {/* Match Breakdown Card (if student logged in) */}
            {isAuthenticated && user?.role === 'student' && (
              <div className="p-4 rounded-md bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900">
                    Deterministic Skill Overlap Breakdown
                  </span>
                  {matchDetails && (
                    <span className="font-mono font-bold text-sm text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-200">
                      {matchDetails.match_percentage}% Match
                    </span>
                  )}
                </div>

                {loadingMatch ? (
                  <p className="text-xs text-slate-500">Evaluating required skills...</p>
                ) : matchDetails ? (
                  <div className="space-y-2 text-xs">
                    <div>
                      <span className="text-[11px] font-semibold text-slate-500 block mb-1">
                        Matching Skills ({matchDetails.matching_skills.length})
                      </span>
                      {matchDetails.matching_skills.length === 0 ? (
                        <p className="text-slate-400 italic">None</p>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {matchDetails.matching_skills.map((s, i) => (
                            <span key={i} className="px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
                              ✓ {s}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div>
                      <span className="text-[11px] font-semibold text-slate-500 block mb-1">
                        Missing Required Skills ({matchDetails.missing_skills.length})
                      </span>
                      {matchDetails.missing_skills.length === 0 ? (
                        <p className="text-emerald-700 font-medium">All required skills present.</p>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {matchDetails.missing_skills.map((s, i) => (
                            <span key={i} className="px-2 py-0.5 rounded text-[11px] font-medium bg-rose-50 text-rose-800 border border-rose-200">
                              ✕ {s}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <p className="text-[10px] text-slate-400 pt-1">
                      {matchDetails.disclaimer}
                    </p>
                  </div>
                ) : null}
              </div>
            )}

            {/* Full Job Description */}
            <div className="space-y-2 text-xs text-slate-700 leading-relaxed">
              <span className="font-bold text-slate-900 text-sm block">Job Description & Responsibilities</span>
              <p className="whitespace-pre-line">{selectedJob.description}</p>
            </div>

            {/* Requirements & Experience */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-slate-700 pt-2 border-t border-slate-100">
              <div>
                <span className="font-bold text-slate-900 block mb-1">Minimum Qualification</span>
                <p>{selectedJob.minimum_qualification || 'B.Tech / B.E. / MCA'}</p>
              </div>
              <div>
                <span className="font-bold text-slate-900 block mb-1">Experience Level</span>
                <p>{selectedJob.experience_required || 'Entry Level'}</p>
              </div>
            </div>

            {/* Preferred Skills */}
            {selectedJob.preferred_skills.length > 0 && (
              <div className="space-y-1 text-xs">
                <span className="font-bold text-slate-900 block">Preferred Additional Competencies</span>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {selectedJob.preferred_skills.map((p, idx) => (
                    <span key={idx} className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200 text-[11px]">
                      {p}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs text-slate-500 font-mono">
                {selectedJob.deadline ? `Deadline: ${new Date(selectedJob.deadline).toLocaleDateString()}` : 'Rolling admissions'}
              </span>

              {isAuthenticated && user?.role === 'student' ? (
                selectedJob.has_applied ? (
                  <span className="px-4 py-2 rounded-md text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200">
                    Application Submitted
                  </span>
                ) : (
                  <button
                    onClick={handleApply}
                    disabled={applying}
                    className="px-4 py-2 rounded-md text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 transition-colors"
                  >
                    {applying ? 'Submitting Application...' : 'Submit Application'}
                  </button>
                )
              ) : (
                <span className="text-xs text-slate-500 italic">
                  Sign in as a student to apply
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
