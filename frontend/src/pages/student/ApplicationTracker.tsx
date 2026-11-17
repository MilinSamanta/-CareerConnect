import React, { useState, useEffect } from 'react';
import { getMyApplicationsApi } from '../../services/api';
import { Application } from '../../types';
import { 
  Layers, 
  Building, 
  MapPin
} from 'lucide-react';

const STATUS_OPTIONS = [
  'All',
  'Applied',
  'Under Review',
  'Shortlisted',
  'Interview Scheduled',
  'Selected',
  'Rejected'
];

export const ApplicationTracker: React.FC = () => {
  const [applications, setApplications] = useState<Application[]>([]);
  const [selectedStatus, setSelectedStatus] = useState<string>('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadApplications();
  }, [selectedStatus]);

  const loadApplications = async () => {
    setLoading(true);
    try {
      const statusParam = selectedStatus === 'All' ? undefined : selectedStatus;
      const data = await getMyApplicationsApi(statusParam);
      setApplications(data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to retrieve application history.');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Selected':
        return 'bg-emerald-50 text-emerald-800 border-emerald-300 font-bold';
      case 'Shortlisted':
      case 'Interview Scheduled':
        return 'bg-blue-50 text-blue-800 border-blue-300 font-semibold';
      case 'Under Review':
        return 'bg-amber-50 text-amber-800 border-amber-300 font-medium';
      case 'Rejected':
        return 'bg-rose-50 text-rose-800 border-rose-300 font-medium';
      default:
        return 'bg-slate-100 text-slate-800 border-slate-300 font-medium';
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Placement Application Tracker
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Monitor your recruitment workflow stages, assessment feedback, and formal offer decisions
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
        <div className="p-4 rounded-md bg-rose-50 border border-rose-200 text-xs text-rose-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-16 text-center">
          <div className="inline-block w-8 h-8 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
          <p className="mt-3 text-xs text-slate-500 font-medium">Loading applications...</p>
        </div>
      ) : applications.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-lg border border-slate-200 space-y-2">
          <Layers className="mx-auto w-8 h-8 text-slate-400" />
          <h3 className="text-sm font-bold text-slate-900">No applications found</h3>
          <p className="text-xs text-slate-500">
            {selectedStatus === 'All'
              ? 'You have not submitted applications to any campus drives yet.'
              : `No applications currently have the status "${selectedStatus}".`}
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold">
                <tr>
                  <th scope="col" className="px-6 py-3">Job Title & Company</th>
                  <th scope="col" className="px-6 py-3">Location & Type</th>
                  <th scope="col" className="px-6 py-3">Skill Overlap</th>
                  <th scope="col" className="px-6 py-3">Applied On</th>
                  <th scope="col" className="px-6 py-3">Current Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {applications.map((app) => (
                  <tr key={app.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-6 py-4">
                      <div className="font-bold text-slate-900 text-sm">{app.job_title}</div>
                      <div className="flex items-center gap-1.5 text-slate-500 mt-0.5 font-medium">
                        <Building className="w-3.5 h-3.5 text-slate-400" />
                        <span>{app.company_name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1.5 text-slate-700">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        <span>{app.location}</span>
                      </div>
                      <span className="inline-block mt-1 px-1.5 py-0.5 rounded text-[10px] bg-slate-100 border border-slate-200 text-slate-600 font-medium">
                        {app.job_type}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="font-mono font-bold text-slate-900">
                        {app.match_percentage}%
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-500 font-mono">
                      {new Date(app.applied_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded border text-xs ${getStatusBadge(app.status)}`}>
                        {app.status}
                      </span>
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
