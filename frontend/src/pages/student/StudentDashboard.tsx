import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getStudentDashboardApi } from '../../services/api';
import { StudentDashboardStats } from '../../types';
import { 
  FileText, 
  Target, 
  Layers, 
  ArrowRight, 
  AlertTriangle,
  Building,
  MapPin,
  TrendingUp
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

export const StudentDashboard: React.FC = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState<StudentDashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getStudentDashboardApi();
      setStats(data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to load dashboard metrics.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <div className="inline-block w-8 h-8 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
        <p className="mt-3 text-xs text-slate-500 font-medium">Loading placement metrics...</p>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="p-4 rounded-md bg-rose-50 border border-rose-200 text-rose-800 text-xs">
          {error || 'Unable to retrieve dashboard information.'}
        </div>
      </div>
    );
  }

  // Chart data from real distribution
  const chartData = stats.application_status_distribution.map((d) => ({
    name: d.status,
    count: d.count,
  }));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Welcome Banner */}
      <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Welcome back, {user?.fullName}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Student Placement Portal | Verified Skills: <span className="font-semibold text-slate-800">{stats.verified_skills_count}</span> | Resume Status: <span className={`font-semibold ${stats.has_resume ? 'text-emerald-700' : 'text-amber-700'}`}>{stats.has_resume ? 'Uploaded' : 'Action Required'}</span>
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <Link
            to="/student/resumes"
            className="px-3 py-2 text-xs font-semibold rounded-md border border-slate-300 text-slate-800 bg-white hover:bg-slate-50 transition-colors"
          >
            Upload Resume
          </Link>
          <Link
            to="/jobs"
            className="px-3.5 py-2 text-xs font-semibold rounded-md text-white bg-slate-900 hover:bg-slate-800 transition-colors"
          >
            Browse Jobs
          </Link>
        </div>
      </div>

      {/* Resume Reminder if missing */}
      {!stats.has_resume && (
        <div className="p-4 rounded-md bg-amber-50 border border-amber-200 flex items-start space-x-3 text-xs text-amber-900">
          <AlertTriangle className="w-4 h-4 text-amber-700 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <span className="font-semibold text-amber-950">Resume Required for Placement Drives:</span> Upload your PDF resume so the PyMuPDF parser can extract your skills and calculate job compatibility scores.
          </div>
          <Link to="/student/resumes" className="font-semibold underline text-amber-950 hover:text-amber-800">
            Upload Now
          </Link>
        </div>
      )}

      {/* Stat Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white p-4 rounded-md border border-slate-200 space-y-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Available Jobs</span>
          <div className="text-2xl font-bold text-slate-900">{stats.total_available_jobs}</div>
          <p className="text-[11px] text-slate-500">Active campus drives</p>
        </div>

        <div className="bg-white p-4 rounded-md border border-slate-200 space-y-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Matching Jobs</span>
          <div className="text-2xl font-bold text-slate-900">{stats.matching_jobs_count}</div>
          <p className="text-[11px] text-emerald-700 font-medium">≥ 50% skill overlap</p>
        </div>

        <div className="bg-white p-4 rounded-md border border-slate-200 space-y-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Applications</span>
          <div className="text-2xl font-bold text-slate-900">{stats.total_applications}</div>
          <p className="text-[11px] text-slate-500">Submitted to date</p>
        </div>

        <div className="bg-white p-4 rounded-md border border-slate-200 space-y-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Shortlisted</span>
          <div className="text-2xl font-bold text-emerald-800">{stats.shortlisted_count}</div>
          <p className="text-[11px] text-slate-500">Under interview process</p>
        </div>

        <div className="bg-white p-4 rounded-md border border-slate-200 space-y-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Offers / Selected</span>
          <div className="text-2xl font-bold text-emerald-800">{stats.selected_count}</div>
          <p className="text-[11px] text-slate-500">Confirmed placement</p>
        </div>
      </div>

      {/* Main Grid: Recommended Opportunities & Application Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Recent Recommended Jobs */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Target className="w-4 h-4 text-slate-600" />
              <span>Campus Recruitment Opportunities</span>
            </h2>
            <Link to="/jobs" className="text-xs font-semibold text-slate-800 hover:underline flex items-center gap-1">
              <span>View All</span> <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="space-y-3">
            {stats.recent_jobs.length === 0 ? (
              <div className="p-8 text-center bg-white rounded-md border border-slate-200 text-xs text-slate-500">
                No active recruitment postings at this time.
              </div>
            ) : (
              stats.recent_jobs.slice(0, 4).map((job) => (
                <div key={job.id} className="bg-white p-5 rounded-md border border-slate-200 space-y-3 hover:border-slate-300 transition-colors">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">{job.title}</h3>
                      <div className="flex items-center space-x-3 text-xs text-slate-500 mt-0.5">
                        <span className="flex items-center gap-1 font-medium text-slate-700">
                          <Building className="w-3.5 h-3.5 text-slate-400" /> {job.company_name}
                        </span>
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" /> {job.location}
                        </span>
                      </div>
                    </div>
                    {job.match_percentage !== null && job.match_percentage !== undefined && (
                      <div className="text-right">
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-slate-100 text-slate-800 border border-slate-200">
                          {job.match_percentage}% Skill Overlap
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {job.required_skills.map((s, idx) => (
                      <span key={idx} className="px-2 py-0.5 bg-slate-50 text-slate-700 rounded text-[11px] border border-slate-200">
                        {s}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                    <span className="text-slate-500 font-mono">{job.salary_range || 'Competitive'}</span>
                    <Link
                      to="/jobs"
                      className="font-semibold text-slate-900 hover:underline flex items-center gap-1"
                    >
                      <span>{job.has_applied ? 'View Application' : 'Inspect Details'}</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Column: Application Status Distribution & Quick Links */}
        <div className="space-y-6">
          <div className="bg-white p-5 rounded-md border border-slate-200 space-y-4">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-slate-600" />
              <span>Application Pipeline</span>
            </h2>

            {chartData.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-500">
                No submitted applications yet. Apply to campus postings to track your pipeline.
              </div>
            ) : (
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} interval={0} />
                    <YAxis tick={{ fontSize: 10, fill: '#64748b' }} allowDecimals={false} />
                    <Tooltip contentStyle={{ fontSize: '11px', borderRadius: '4px', border: '1px solid #cbd5e1' }} />
                    <Bar dataKey="count" fill="#0f172a" radius={[2, 2, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Functional Navigation Cards */}
          <div className="bg-white p-5 rounded-md border border-slate-200 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Student Modules
            </h3>
            <div className="space-y-2">
              <Link
                to="/student/resumes"
                className="p-3 rounded border border-slate-200 hover:border-slate-300 flex items-center justify-between text-xs font-medium text-slate-800 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-slate-500" />
                  <span>Resume Text Extractor</span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
              </Link>

              <Link
                to="/student/skill-gaps"
                className="p-3 rounded border border-slate-200 hover:border-slate-300 flex items-center justify-between text-xs font-medium text-slate-800 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <Target className="w-4 h-4 text-slate-500" />
                  <span>Skill Gap Diagnostic</span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
              </Link>

              <Link
                to="/student/applications"
                className="p-3 rounded border border-slate-200 hover:border-slate-300 flex items-center justify-between text-xs font-medium text-slate-800 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-slate-500" />
                  <span>Application Status Tracker</span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
