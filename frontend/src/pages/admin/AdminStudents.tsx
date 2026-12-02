import React, { useState, useEffect, useMemo } from 'react';
import { getAdminStudentsApi } from '../../services/api';
import { AdminStudentSummary } from '../../types';
import { Search, CheckCircle2, XCircle, Users, ArrowRight } from 'lucide-react';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/EmptyState';
import { TableSkeleton } from '../../components/ui/Skeleton';
import { StudentDetailModal } from '../../components/admin/StudentDetailModal';

type SortOption = 'newest' | 'cgpa' | 'skills' | 'applications';

export const AdminStudents: React.FC = () => {
  const [students, setStudents] = useState<AdminStudentSummary[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  const [resumeFilter, setResumeFilter] = useState<'all' | 'uploaded' | 'pending'>('all');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState<number | null>(null);

  const loadStudents = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAdminStudentsApi();
      setStudents(data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to load student directory.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStudents();
  }, []);

  const departments = useMemo(() => {
    const set = new Set<string>();
    students.forEach((s) => {
      if (s.department && s.department !== 'N/A') set.add(s.department);
    });
    return ['All', ...Array.from(set).sort()];
  }, [students]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const list = students.filter((s) => {
      const matchesQuery =
        !q ||
        s.full_name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.department.toLowerCase().includes(q);
      const matchesDept = deptFilter === 'All' || s.department === deptFilter;
      const matchesResume =
        resumeFilter === 'all' ||
        (resumeFilter === 'uploaded' && s.has_resume) ||
        (resumeFilter === 'pending' && !s.has_resume);
      return matchesQuery && matchesDept && matchesResume;
    });

    list.sort((a, b) => {
      if (sortBy === 'cgpa') return (b.cgpa ?? -1) - (a.cgpa ?? -1);
      if (sortBy === 'skills') return b.skills_count - a.skills_count;
      if (sortBy === 'applications') return b.applications_count - a.applications_count;
      return new Date(b.registered_at).getTime() - new Date(a.registered_at).getTime();
    });

    return list;
  }, [students, searchQuery, deptFilter, resumeFilter, sortBy]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <PageHeader
        eyebrow="Cohort Roster"
        title="Enrolled Student Directory"
        description="Filter candidates by department and resume readiness, inspect academic standing, and open detailed skill & application profiles."
        actions={
          <div className="text-xs font-mono text-ink-muted bg-surface border border-border px-3 py-1.5 rounded-md tabular-nums">
            {filteredStudents.length} of {students.length} students
          </div>
        }
      />

      {/* Filter Toolbar */}
      <div className="bg-surface p-4 rounded-lg border border-border grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-5 relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-ink-muted">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            placeholder="Search by student name, email, or department..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm rounded-md border border-border-strong bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
          />
        </div>

        <div className="md:col-span-3">
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            aria-label="Filter by department"
            className="w-full px-3 py-2 text-sm rounded-md border border-border-strong bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
          >
            {departments.map((d) => (
              <option key={d} value={d}>
                {d === 'All' ? 'All Departments' : d}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <select
            value={resumeFilter}
            onChange={(e) => setResumeFilter(e.target.value as 'all' | 'uploaded' | 'pending')}
            aria-label="Filter by resume status"
            className="w-full px-3 py-2 text-sm rounded-md border border-border-strong bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
          >
            <option value="all">Resume: All</option>
            <option value="uploaded">Uploaded</option>
            <option value="pending">Pending</option>
          </select>
        </div>

        <div className="md:col-span-2">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label="Sort students"
            className="w-full px-3 py-2 text-sm rounded-md border border-border-strong bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
          >
            <option value="newest">Sort: Newest</option>
            <option value="cgpa">Sort: Highest CGPA</option>
            <option value="skills">Sort: Most Skills</option>
            <option value="applications">Sort: Applications</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 flex items-center justify-between gap-4 text-xs text-rose-900">
          <span>{error}</span>
          <Button variant="outline" size="sm" onClick={loadStudents}>
            Retry
          </Button>
        </div>
      )}

      {loading ? (
        <TableSkeleton />
      ) : filteredStudents.length === 0 ? (
        <EmptyState
          icon={<Users className="w-5 h-5" />}
          title="No students match your criteria"
          description="Try clearing your department, resume status, or search filter."
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSearchQuery('');
                setDeptFilter('All');
                setResumeFilter('all');
              }}
            >
              Reset filters
            </Button>
          }
        />
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block bg-surface rounded-lg border border-border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-border text-left text-xs">
                <thead className="bg-canvas text-ink-muted uppercase tracking-wider font-semibold">
                  <tr>
                    <th className="px-5 py-3.5">Candidate</th>
                    <th className="px-5 py-3.5">Department & Institution</th>
                    <th className="px-5 py-3.5">Academic Standing</th>
                    <th className="px-5 py-3.5">Resume</th>
                    <th className="px-5 py-3.5">Skills</th>
                    <th className="px-5 py-3.5">Applications</th>
                    <th className="px-5 py-3.5 text-right">Profile</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-ink-secondary">
                  {filteredStudents.map((s) => (
                    <tr key={s.id} className="hover:bg-canvas/60 transition-colors">
                      <td className="px-5 py-4">
                        <div className="font-bold text-ink text-sm">{s.full_name}</div>
                        <div className="text-ink-muted font-mono text-[11px]">{s.email}</div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="font-medium text-ink">{s.department}</div>
                        <div className="text-ink-muted text-[11px] truncate max-w-xs">
                          {s.college_name}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="font-mono font-bold text-ink">
                          {s.cgpa ? `${s.cgpa} CGPA` : 'Pending'}
                        </div>
                        <div className="text-ink-muted text-[11px]">
                          Class of {s.graduation_year || 'N/A'}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        {s.has_resume ? (
                          <Badge tone="success">
                            <CheckCircle2 className="w-3 h-3" /> Uploaded
                          </Badge>
                        ) : (
                          <Badge tone="neutral">
                            <XCircle className="w-3 h-3" /> Pending
                          </Badge>
                        )}
                      </td>
                      <td className="px-5 py-4 font-mono font-bold text-ink tabular-nums">
                        {s.skills_count}
                      </td>
                      <td className="px-5 py-4 font-mono font-bold text-ink tabular-nums">
                        {s.applications_count}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedStudentId(s.id)}
                          iconRight={<ArrowRight className="w-3.5 h-3.5" />}
                        >
                          Inspect
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden space-y-3">
            {filteredStudents.map((s) => (
              <div
                key={s.id}
                className="bg-surface rounded-lg border border-border p-4 space-y-3 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-ink">{s.full_name}</h3>
                    <p className="text-ink-muted font-mono text-[11px]">{s.email}</p>
                    <p className="text-ink-secondary mt-0.5">{s.department}</p>
                  </div>
                  <Badge tone={s.has_resume ? 'success' : 'neutral'}>
                    {s.has_resume ? 'Resume OK' : 'No Resume'}
                  </Badge>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-border">
                  <div className="flex items-center gap-3 font-mono text-ink">
                    <span>{s.cgpa ? `${s.cgpa} CGPA` : 'CGPA N/A'}</span>
                    <span className="text-ink-muted">•</span>
                    <span>{s.skills_count} skills</span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedStudentId(s.id)}
                  >
                    Inspect
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <StudentDetailModal
        studentId={selectedStudentId}
        onClose={() => setSelectedStudentId(null)}
      />
    </div>
  );
};
