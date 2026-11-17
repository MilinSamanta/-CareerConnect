import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getAdminDashboardApi } from '../../services/api';
import { AdminDashboardStats } from '../../types';
import { 
  ArrowRight, 
  TrendingUp, 
  School, 
  Plus
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

export const AdminDashboard: React.FC = () => {
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const data = await getAdminDashboardApi();
      setStats(data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to load administrator metrics.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <div className="inline-block w-8 h-8 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
        <p className="mt-3 text-xs text-slate-500 font-medium">Loading administrative diagnostics...</p>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="p-4 rounded-md bg-rose-50 border border-rose-200 text-rose-800 text-xs">
          {error || 'Unable to retrieve administrative dashboard.'}
        </div>
      </div>
    );
  }

  const deptData = stats.department_stats.map((d) => ({
    name: d.department.length > 15 ? d.department.substring(0, 15) + '...' : d.department,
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
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4 border-b border-slate-200 gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Placement Cell Administration Console
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Aggregate institutional recruitment telemetry, departmental placement rates, and candidate pipeline tracking
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <Link
            to="/admin/jobs"
            className="inline-flex items-center px-3.5 py-2 rounded-md text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 transition-colors"
          >
            <Plus className="w-3.5 h-3.5 mr-1.5" />
            <span>Create Job Drive</span>
          </Link>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white p-4 rounded-md border border-slate-200 space-y-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Registered Students</span>
          <div className="text-2xl font-bold text-slate-900">{stats.total_registered_students}</div>
          <p className="text-[11px] text-slate-500">Enrolled candidates</p>
        </div>

        <div className="bg-white p-4 rounded-md border border-slate-200 space-y-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Active Job Postings</span>
          <div className="text-2xl font-bold text-slate-900">{stats.total_jobs}</div>
          <p className="text-[11px] text-slate-500">Campus hiring drives</p>
        </div>

        <div className="bg-white p-4 rounded-md border border-slate-200 space-y-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Total Applications</span>
          <div className="text-2xl font-bold text-slate-900">{stats.total_applications}</div>
          <p className="text-[11px] text-slate-500">Submitted in platform</p>
        </div>

        <div className="bg-white p-4 rounded-md border border-slate-200 space-y-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Shortlisted</span>
          <div className="text-2xl font-bold text-emerald-800">{stats.shortlisted_applications}</div>
          <p className="text-[11px] text-slate-500">Interview stage</p>
        </div>

        <div className="bg-white p-4 rounded-md border border-slate-200 space-y-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Confirmed Offers</span>
          <div className="text-2xl font-bold text-emerald-800">{stats.selected_applications}</div>
          <p className="text-[11px] text-slate-500">Selected candidates</p>
        </div>
      </div>

      {/* Two Column Charts: Department Placement Rates & Application Pipeline */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <School className="w-4 h-4 text-slate-600" />
            <span>Students by Academic Department</span>
          </h2>
          {deptData.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500">No departmental statistics available.</div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={deptData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} angle={-15} textAnchor="end" />
                  <YAxis tick={{ fontSize: 10, fill: '#64748b' }} allowDecimals={false} />
                  <Tooltip contentStyle={{ fontSize: '11px', borderRadius: '4px', border: '1px solid #cbd5e1' }} />
                  <Bar dataKey="students" fill="#0f172a" name="Total Students" radius={[2, 2, 0, 0]} />
                  <Bar dataKey="placed" fill="#10b981" name="Placed" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-slate-600" />
            <span>Recruitment Pipeline Stage Distribution</span>
          </h2>
          {statusData.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500">No application submissions logged yet.</div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={statusData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} />
                  <YAxis tick={{ fontSize: 10, fill: '#64748b' }} allowDecimals={false} />
                  <Tooltip contentStyle={{ fontSize: '11px', borderRadius: '4px', border: '1px solid #cbd5e1' }} />
                  <Bar dataKey="count" fill="#0359a1" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Recent Applications Feed */}
      <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden space-y-4 p-6">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <h2 className="text-base font-bold text-slate-900">Recent Candidate Applications</h2>
          <Link to="/admin/applications" className="text-xs font-semibold text-slate-900 hover:underline flex items-center gap-1">
            <span>Manage All Applications</span> <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {stats.recent_applications.length === 0 ? (
          <p className="text-xs text-slate-500 italic py-6 text-center">No applications submitted yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-semibold uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-2.5">Candidate Name</th>
                  <th className="px-4 py-2.5">Department</th>
                  <th className="px-4 py-2.5">Target Job Drive</th>
                  <th className="px-4 py-2.5">Skill Overlap</th>
                  <th className="px-4 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {stats.recent_applications.map((app) => (
                  <tr key={app.id}>
                    <td className="px-4 py-3 font-bold text-slate-900">{app.student_name}</td>
                    <td className="px-4 py-3 text-slate-600">{app.student_department || 'N/A'}</td>
                    <td className="px-4 py-3 text-slate-800 font-medium">{app.job_title} ({app.company_name})</td>
                    <td className="px-4 py-3 font-mono font-bold text-slate-900">{app.match_percentage}%</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 text-slate-800 border border-slate-200">
                        {app.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
