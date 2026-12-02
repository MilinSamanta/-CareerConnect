import React, { useState, useEffect, useMemo } from 'react';
import {
  getJobsApi,
  createJobApi,
  updateJobApi,
  deleteJobApi,
} from '../../services/api';
import { Job, JobCreatePayload } from '../../types';
import { useToast } from '../../context/ToastContext';
import {
  Plus,
  Trash2,
  Pencil,
  AlertCircle,
  Search,
  Briefcase,
  PauseCircle,
  PlayCircle,
} from 'lucide-react';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { TableSkeleton } from '../../components/ui/Skeleton';

export const AdminJobs: React.FC = () => {
  const { showToast } = useToast();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'closed'>('all');

  // Create / Edit Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<Job | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Delete Confirmation
  const [deleteTarget, setDeleteTarget] = useState<Job | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Form Fields
  const [title, setTitle] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [jobType, setJobType] = useState('Full-time');
  const [salaryRange, setSalaryRange] = useState('');
  const [minimumQualification, setMinimumQualification] = useState('B.Tech / B.E.');
  const [experienceRequired, setExperienceRequired] = useState('Fresher');
  const [deadline, setDeadline] = useState('');
  const [requiredSkillsStr, setRequiredSkillsStr] = useState('');
  const [preferredSkillsStr, setPreferredSkillsStr] = useState('');

  const loadJobs = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getJobsApi({ include_inactive: true, limit: 100 } as any);
      setJobs(data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to load job listings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadJobs();
  }, []);

  const resetForm = () => {
    setEditingJob(null);
    setFormError(null);
    setTitle('');
    setCompanyName('');
    setDescription('');
    setLocation('');
    setJobType('Full-time');
    setSalaryRange('');
    setMinimumQualification('B.Tech / B.E.');
    setExperienceRequired('Fresher');
    setDeadline('');
    setRequiredSkillsStr('');
    setPreferredSkillsStr('');
  };

  const openCreateModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const openEditModal = (job: Job) => {
    setEditingJob(job);
    setFormError(null);
    setTitle(job.title);
    setCompanyName(job.company_name);
    setDescription(job.description);
    setLocation(job.location);
    setJobType(job.job_type);
    setSalaryRange(job.salary_range || '');
    setMinimumQualification(job.minimum_qualification || 'B.Tech / B.E.');
    setExperienceRequired(job.experience_required || 'Fresher');
    setDeadline(job.deadline ? job.deadline.slice(0, 10) : '');
    setRequiredSkillsStr(job.required_skills.join(', '));
    setPreferredSkillsStr(job.preferred_skills.join(', '));
    setIsModalOpen(true);
  };

  const handleSaveJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !companyName.trim() || description.trim().length < 10 || !location.trim()) {
      setFormError('Please provide title, company, location, and a description (min 10 chars).');
      return;
    }

    setSubmitting(true);
    setFormError(null);

    const required_skills = requiredSkillsStr
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const preferred_skills = preferredSkillsStr
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload: JobCreatePayload = {
      title: title.trim(),
      company_name: companyName.trim(),
      description: description.trim(),
      location: location.trim(),
      job_type: jobType,
      salary_range: salaryRange.trim() || undefined,
      minimum_qualification: minimumQualification.trim() || undefined,
      experience_required: experienceRequired.trim() || undefined,
      deadline: deadline ? new Date(`${deadline}T23:59:59Z`).toISOString() : undefined,
      required_skills,
      preferred_skills,
    };

    try {
      if (editingJob) {
        await updateJobApi(editingJob.id, payload);
        showToast(`Updated "${payload.title}".`, 'success');
      } else {
        await createJobApi(payload);
        showToast(`Published "${payload.title}" to campus board.`, 'success');
      }
      setIsModalOpen(false);
      resetForm();
      await loadJobs();
    } catch (err: any) {
      setFormError(err.response?.data?.detail || 'Failed to save job drive.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (job: Job) => {
    try {
      const updated = await updateJobApi(job.id, { is_active: !job.is_active });
      setJobs((prev) => prev.map((j) => (j.id === job.id ? updated : j)));
      showToast(
        updated.is_active ? `Re-opened "${job.title}".` : `Closed "${job.title}".`,
        'info'
      );
    } catch (err: any) {
      showToast(err.response?.data?.detail || 'Failed to update drive status.', 'error');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteJobApi(deleteTarget.id);
      showToast(`Deleted "${deleteTarget.title}".`, 'info');
      setDeleteTarget(null);
      await loadJobs();
    } catch (err: any) {
      showToast(err.response?.data?.detail || 'Failed to delete job drive.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const filteredJobs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return jobs.filter((job) => {
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && job.is_active) ||
        (statusFilter === 'closed' && !job.is_active);
      const matchesSearch =
        !q ||
        job.title.toLowerCase().includes(q) ||
        job.company_name.toLowerCase().includes(q) ||
        job.location.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [jobs, searchQuery, statusFilter]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <PageHeader
        eyebrow="Drive Administration"
        title="Campus Hiring Drives"
        description="Publish new employer vacancies, update required competencies, pause closed drives, and inspect applicant counts."
        actions={
          <Button
            variant="primary"
            size="sm"
            onClick={openCreateModal}
            iconLeft={<Plus className="w-4 h-4" />}
          >
            New Job Drive
          </Button>
        }
      />

      {/* Search & Filter */}
      <div className="bg-surface p-4 rounded-lg border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-ink-muted">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            placeholder="Search by role, company, or location..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm rounded-md border border-border-strong bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
          />
        </div>

        <div className="flex items-center gap-1.5">
          {(['all', 'active', 'closed'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold capitalize border transition-colors ${
                statusFilter === tab
                  ? 'bg-brand-600 text-white border-brand-600'
                  : 'bg-canvas text-ink-secondary border-border hover:border-border-strong'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 flex items-center justify-between gap-4 text-xs text-rose-900">
          <span>{error}</span>
          <Button variant="outline" size="sm" onClick={loadJobs}>
            Retry
          </Button>
        </div>
      )}

      {loading ? (
        <TableSkeleton />
      ) : filteredJobs.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="w-5 h-5" />}
          title="No hiring drives found"
          description="Create a new campus recruitment drive or adjust your search filter."
          action={
            <Button variant="primary" size="sm" onClick={openCreateModal}>
              Create Job Drive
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
                    <th className="px-5 py-3.5">Role & Partner</th>
                    <th className="px-5 py-3.5">Location & Type</th>
                    <th className="px-5 py-3.5">Required Skills</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5">Applicants</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-ink-secondary">
                  {filteredJobs.map((job) => (
                    <tr key={job.id} className="hover:bg-canvas/60 transition-colors">
                      <td className="px-5 py-4">
                        <div className="font-bold text-ink text-sm">{job.title}</div>
                        <div className="text-ink-muted font-medium">{job.company_name}</div>
                        {job.salary_range && (
                          <div className="font-mono text-[11px] text-ink-secondary mt-0.5">
                            {job.salary_range}
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <div className="text-ink">{job.location}</div>
                        <Badge tone="neutral" className="mt-1">
                          {job.job_type}
                        </Badge>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap gap-1 max-w-xs">
                          {job.required_skills.map((s, idx) => (
                            <span
                              key={idx}
                              className="px-1.5 py-0.5 rounded text-[11px] bg-canvas text-ink border border-border"
                            >
                              {s}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <Badge tone={job.is_active ? 'success' : 'neutral'}>
                          {job.is_active ? 'Active' : 'Closed'}
                        </Badge>
                      </td>
                      <td className="px-5 py-4 font-mono font-bold text-ink tabular-nums">
                        {job.applications_count}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(job)}
                            className="p-1.5 rounded text-ink-muted hover:text-brand-600 hover:bg-brand-50 transition-colors"
                            title="Edit drive"
                            aria-label={`Edit ${job.title}`}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleActive(job)}
                            className="p-1.5 rounded text-ink-muted hover:text-amber-700 hover:bg-amber-50 transition-colors"
                            title={job.is_active ? 'Close drive' : 'Re-open drive'}
                            aria-label={job.is_active ? `Close ${job.title}` : `Re-open ${job.title}`}
                          >
                            {job.is_active ? (
                              <PauseCircle className="w-4 h-4" />
                            ) : (
                              <PlayCircle className="w-4 h-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(job)}
                            className="p-1.5 rounded text-ink-muted hover:text-rose-700 hover:bg-rose-50 transition-colors"
                            title="Delete drive"
                            aria-label={`Delete ${job.title}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden space-y-3">
            {filteredJobs.map((job) => (
              <div
                key={job.id}
                className="bg-surface rounded-lg border border-border p-4 space-y-3 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-ink">{job.title}</h3>
                    <p className="text-ink-muted">
                      {job.company_name} • {job.location}
                    </p>
                  </div>
                  <Badge tone={job.is_active ? 'success' : 'neutral'}>
                    {job.is_active ? 'Active' : 'Closed'}
                  </Badge>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-border">
                  <span className="font-mono text-ink font-semibold">
                    {job.applications_count} applicants
                  </span>
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={() => openEditModal(job)}>
                      Edit
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => handleToggleActive(job)}>
                      {job.is_active ? 'Close' : 'Re-open'}
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(job)}>
                      Delete
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Create / Edit Job Modal */}
      <Modal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingJob ? 'Edit Campus Hiring Drive' : 'Create Campus Hiring Drive'}
        subtitle="Define eligibility criteria and required technical skills used for candidate matching."
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSaveJob} className="space-y-4 text-xs">
          {formError && (
            <div className="p-3 rounded-md bg-rose-50 border border-rose-200 flex items-start gap-2 text-rose-900">
              <AlertCircle className="w-4 h-4 text-rose-700 flex-shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-ink mb-1">Job Title *</label>
              <input
                type="text"
                required
                placeholder="e.g. Graduate Software Engineer"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-md border border-border-strong bg-surface focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
              />
            </div>

            <div>
              <label className="block font-semibold text-ink mb-1">Company Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Nexus Cloud Technologies"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-md border border-border-strong bg-surface focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-semibold text-ink mb-1">Location *</label>
              <input
                type="text"
                required
                placeholder="e.g. Bengaluru (Hybrid)"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-md border border-border-strong bg-surface focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
              />
            </div>

            <div>
              <label className="block font-semibold text-ink mb-1">Job Type</label>
              <select
                value={jobType}
                onChange={(e) => setJobType(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-md border border-border-strong bg-surface focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
              >
                <option value="Full-time">Full-time</option>
                <option value="Internship">Internship</option>
                <option value="Contract">Contract</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-ink mb-1">Compensation</label>
              <input
                type="text"
                placeholder="e.g. 10 - 14 LPA"
                value={salaryRange}
                onChange={(e) => setSalaryRange(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-md border border-border-strong bg-surface focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-semibold text-ink mb-1">Min. Qualification</label>
              <input
                type="text"
                value={minimumQualification}
                onChange={(e) => setMinimumQualification(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-md border border-border-strong bg-surface focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
              />
            </div>

            <div>
              <label className="block font-semibold text-ink mb-1">Experience</label>
              <input
                type="text"
                value={experienceRequired}
                onChange={(e) => setExperienceRequired(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-md border border-border-strong bg-surface focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
              />
            </div>

            <div>
              <label className="block font-semibold text-ink mb-1">Deadline</label>
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-md border border-border-strong bg-surface font-mono focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-ink mb-1">
              Required Skills (Comma-separated) *
            </label>
            <input
              type="text"
              required
              placeholder="Python, FastAPI, SQL, Git"
              value={requiredSkillsStr}
              onChange={(e) => setRequiredSkillsStr(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-md border border-border-strong bg-surface focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
            />
            <span className="text-[11px] text-ink-muted mt-1 block">
              Defines the exact denominator used to calculate candidate compatibility scores.
            </span>
          </div>

          <div>
            <label className="block font-semibold text-ink mb-1">
              Preferred Skills (Comma-separated)
            </label>
            <input
              type="text"
              placeholder="Docker, Redis, PostgreSQL"
              value={preferredSkillsStr}
              onChange={(e) => setPreferredSkillsStr(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-md border border-border-strong bg-surface focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
            />
          </div>

          <div>
            <label className="block font-semibold text-ink mb-1">
              Job Description & Responsibilities *
            </label>
            <textarea
              rows={4}
              required
              placeholder="Describe day-to-day responsibilities, tech stack, and evaluation rounds..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-md border border-border-strong bg-surface focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-border">
            <Button variant="outline" size="sm" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" loading={submitting}>
              {editingJob ? 'Save Changes' : 'Publish Drive'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title="Delete hiring drive?"
        description={`Deleting "${deleteTarget?.title}" at ${deleteTarget?.company_name} will also remove its ${deleteTarget?.applications_count ?? 0} candidate application record(s). Consider closing the drive instead if you want to preserve history.`}
        confirmLabel="Delete Drive"
      />
    </div>
  );
};
