import React, { useState, useEffect } from 'react';
import { getAllApplicationsAdminApi, updateApplicationStatusApi } from '../../services/api';
import { Application } from '../../types';

const STATUS_OPTIONS = [
  'All',
  'Applied',
  'Under Review',
  'Shortlisted',
  'Interview Scheduled',
  'Selected',
  'Rejected'
];

export const AdminApplications: React.FC = () => {
  const [applications, setApplications] = useState<Application[]>([]);
  const [selectedStatus, setSelectedStatus] = useState<string>('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  useEffect(() => {
    loadApplications();
  }, [selectedStatus]);

  const loadApplications = async () => {
    setLoading(true);
    try {
      const statusParam = selectedStatus === 'All' ? undefined : selectedStatus;
      const data = await getAllApplicationsAdminApi({ status: statusParam });
      setApplications(data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to load applications.');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (appId: number, newStatus: string) => {
    setUpdatingId(appId);
    setError(null);
    try {
      await updateApplicationStatusApi(appId, newStatus);
      // Update local state immediately
      setApplications((prev) =>
        prev.map((a) => (a.id === appId ? { ...a, status: newStatus } : a))
      );
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to update application status.');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Candidate Application Management
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Review candidate qualifications, verify skill overlap scores, and update institutional workflow stages
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {STATUS_OPTIONS.map((status) => (
          <button
            key={status}
            onClick={() => setSelectedStatus(status)}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              selectedStatus === status
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:border-slate-300'
            }`}
          >
            {status}
          </button>
        ))}
      </div>

      {error && (
        <div className="p-3.5 rounded-md bg-rose-50 border border-rose-200 text-xs text-rose-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-16 text-center">
          <div className="inline-block w-8 h-8 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
          <p className="mt-3 text-xs text-slate-500 font-medium">Loading candidate applications...</p>
        </div>
      ) : applications.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-lg border border-slate-200 text-xs text-slate-500">
          No applications match the selected filter.
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold">
                <tr>
                  <th scope="col" className="px-5 py-3">Candidate & Department</th>
                  <th scope="col" className="px-5 py-3">CGPA / Grad Year</th>
                  <th scope="col" className="px-5 py-3">Target Role & Company</th>
                  <th scope="col" className="px-5 py-3">Skill Match</th>
                  <th scope="col" className="px-5 py-3">Submission Date</th>
                  <th scope="col" className="px-5 py-3">Workflow Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {applications.map((app) => (
                  <tr key={app.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-5 py-4">
                      <div className="font-bold text-slate-900 text-sm">{app.student_name}</div>
                      <div className="text-slate-500 font-mono text-[11px]">{app.student_email}</div>
                      <div className="text-[11px] text-slate-600 mt-0.5">{app.student_department || 'General CSE'}</div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="font-bold text-slate-900">
                        {app.student_cgpa ? `${app.student_cgpa} CGPA` : 'Pending'}
                      </div>
                      <div className="text-slate-500 text-[11px]">
                        Class of {app.student_graduation_year || 2026}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="font-bold text-slate-900">{app.job_title}</div>
                      <div className="text-slate-500 text-[11px]">{app.company_name} • {app.job_type}</div>
                    </td>
                    <td className="px-5 py-4">
                      <span className="font-mono font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                        {app.match_percentage}%
                      </span>
                    </td>
                    <td className="px-5 py-4 text-slate-500 font-mono">
                      {new Date(app.applied_at).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-4">
                      <select
                        value={app.status}
                        disabled={updatingId === app.id}
                        onChange={(e) => handleStatusChange(app.id, e.target.value)}
                        className={`px-2.5 py-1 text-xs font-semibold rounded border transition-colors focus:outline-none focus:ring-1 focus:ring-slate-900 ${
                          app.status === 'Selected'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                            : app.status === 'Shortlisted' || app.status === 'Interview Scheduled'
                            ? 'bg-blue-50 text-blue-800 border-blue-300'
                            : app.status === 'Rejected'
                            ? 'bg-rose-50 text-rose-800 border-rose-300'
                            : 'bg-slate-50 text-slate-800 border-slate-300'
                        }`}
                      >
                        <option value="Applied">Applied</option>
                        <option value="Under Review">Under Review</option>
                        <option value="Shortlisted">Shortlisted</option>
                        <option value="Interview Scheduled">Interview Scheduled</option>
                        <option value="Selected">Selected</option>
                        <option value="Rejected">Rejected</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
