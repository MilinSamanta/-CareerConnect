import React, { useState, useEffect } from 'react';
import { getAdminStudentsApi } from '../../services/api';
import { AdminStudentSummary } from '../../types';
import { 
  Search, 
  CheckCircle2, 
  XCircle 
} from 'lucide-react';

export const AdminStudents: React.FC = () => {
  const [students, setStudents] = useState<AdminStudentSummary[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadStudents();
  }, []);

  const loadStudents = async () => {
    setLoading(true);
    try {
      const data = await getAdminStudentsApi();
      setStudents(data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to load student roster.');
    } finally {
      setLoading(false);
    }
  };

  const filteredStudents = students.filter((s) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      s.full_name.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q) ||
      s.department.toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Enrolled Student Directory
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Inspect candidate academic standing, verified skill inventories, and recruitment participation records
        </p>
      </div>

      {/* Search Input */}
      <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm max-w-md">
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            placeholder="Search by student name, email, or department..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs rounded-md border border-slate-300 focus:outline-none focus:ring-1 focus:ring-slate-900 transition-colors"
          />
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-md bg-rose-50 border border-rose-200 text-xs text-rose-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-16 text-center">
          <div className="inline-block w-8 h-8 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
          <p className="mt-3 text-xs text-slate-500 font-medium">Loading student directory...</p>
        </div>
      ) : filteredStudents.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-lg border border-slate-200 text-xs text-slate-500">
          No students match the search criteria.
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold">
                <tr>
                  <th scope="col" className="px-6 py-3">Candidate & Credentials</th>
                  <th scope="col" className="px-6 py-3">Department & College</th>
                  <th scope="col" className="px-6 py-3">Academic Standing</th>
                  <th scope="col" className="px-6 py-3">Resume Status</th>
                  <th scope="col" className="px-6 py-3">Verified Skills</th>
                  <th scope="col" className="px-6 py-3">Applications</th>
                  <th scope="col" className="px-6 py-3">Registered On</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredStudents.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-6 py-4">
                      <div className="font-bold text-slate-900 text-sm">{s.full_name}</div>
                      <div className="text-slate-500 font-mono text-[11px]">{s.email}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-medium text-slate-900">{s.department}</div>
                      <div className="text-slate-500 text-[11px] truncate max-w-xs">{s.college_name}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-bold text-slate-900">
                        {s.cgpa ? `${s.cgpa} CGPA` : 'Pending'}
                      </div>
                      <div className="text-slate-500 text-[11px]">
                        Class of {s.graduation_year || 'N/A'}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {s.has_resume ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3 mr-1" /> Uploaded
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-600 border border-slate-200">
                          <XCircle className="w-3 h-3 mr-1 text-slate-400" /> Pending
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 font-mono font-bold text-slate-900">
                      {s.skills_count}
                    </td>
                    <td className="px-6 py-4 font-mono font-bold text-slate-900">
                      {s.applications_count}
                    </td>
                    <td className="px-6 py-4 text-slate-500 font-mono">
                      {new Date(s.registered_at).toLocaleDateString()}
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
