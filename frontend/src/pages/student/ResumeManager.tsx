import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  uploadResumeApi,
  getResumesApi,
  applyExtractedSkillsApi,
  deleteResumeApi,
  getStudentProfileApi,
} from '../../services/api';
import { Resume } from '../../types';
import { useToast } from '../../context/ToastContext';
import {
  Upload,
  FileText,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Trash2,
  PlusCircle,
  ArrowRight,
  Check,
} from 'lucide-react';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { SkeletonBlock } from '../../components/ui/Skeleton';

export const ResumeManager: React.FC = () => {
  const { showToast } = useToast();
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [selectedResume, setSelectedResume] = useState<Resume | null>(null);
  const [existingSkills, setExistingSkills] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedSkillsToImport, setSelectedSkillsToImport] = useState<string[]>([]);
  const [importing, setImporting] = useState(false);
  const [importedNow, setImportedNow] = useState(false);

  // Confirm delete dialog
  const [deleteTarget, setDeleteTarget] = useState<Resume | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = async (keepSelectionId?: number) => {
    setLoading(true);
    try {
      const [resumeList, profile] = await Promise.all([
        getResumesApi(),
        getStudentProfileApi().catch(() => null),
      ]);
      setResumes(resumeList);

      const profileSkillSet = new Set(
        (profile?.skills || []).map((s) => s.skill_name.trim().toLowerCase())
      );
      setExistingSkills(profileSkillSet);

      const target =
        (keepSelectionId ? resumeList.find((r) => r.id === keepSelectionId) : null) ||
        resumeList[0] ||
        null;

      setSelectedResume(target);
      if (target?.parsed_data?.technical_skills) {
        // Default-select skills not yet in profile
        const newOnly = target.parsed_data.technical_skills.filter(
          (sk) => !profileSkillSet.has(sk.trim().toLowerCase())
        );
        setSelectedSkillsToImport(
          newOnly.length > 0 ? newOnly : target.parsed_data.technical_skills
        );
      } else {
        setSelectedSkillsToImport([]);
      }
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to load resume documents.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const processFileUpload = async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setError('Invalid file format. Please upload a PDF document (.pdf).');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('File exceeds the 5 MB size limit.');
      return;
    }

    setError(null);
    setImportedNow(false);
    setUploading(true);

    try {
      const newResume = await uploadResumeApi(file);
      showToast('Resume uploaded and parsed via PyMuPDF.', 'success');
      await loadData(newResume.id);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Error uploading and parsing PDF document.');
    } finally {
      setUploading(false);
    }
  };

  const handleFileInput = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await processFileUpload(file);
    }
    e.target.value = '';
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      await processFileUpload(file);
    }
  };

  const handleSelectResume = (r: Resume) => {
    setSelectedResume(r);
    setImportedNow(false);
    if (r.parsed_data?.technical_skills) {
      const newOnly = r.parsed_data.technical_skills.filter(
        (sk) => !existingSkills.has(sk.trim().toLowerCase())
      );
      setSelectedSkillsToImport(newOnly.length > 0 ? newOnly : r.parsed_data.technical_skills);
    } else {
      setSelectedSkillsToImport([]);
    }
  };

  const toggleSkillSelect = (skill: string) => {
    setSelectedSkillsToImport((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill]
    );
  };

  const handleImportSkills = async () => {
    if (!selectedResume || selectedSkillsToImport.length === 0) return;
    setImporting(true);
    setError(null);
    try {
      const res = await applyExtractedSkillsApi(selectedResume.id, selectedSkillsToImport);
      showToast(res.message, 'success');
      setImportedNow(true);
      await loadData(selectedResume.id);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to import skills into profile.');
    } finally {
      setImporting(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteResumeApi(deleteTarget.id);
      showToast(`Deleted "${deleteTarget.filename}".`, 'info');
      setDeleteTarget(null);
      await loadData();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to delete resume.');
    } finally {
      setDeleting(false);
    }
  };

  const parsed = selectedResume?.parsed_data;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <PageHeader
        eyebrow="Resume Vault"
        title="Resume Parser & Document Manager"
        description="Upload a digital PDF resume to extract technical skills, contact information, education, and project titles deterministically via PyMuPDF."
        actions={
          <Link to="/student/profile">
            <Button variant="outline" size="sm" iconRight={<ArrowRight className="w-3.5 h-3.5" />}>
              View Skill Inventory
            </Button>
          </Link>
        }
      />

      {error && (
        <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-900">
          <AlertCircle className="w-4 h-4 text-rose-700 flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {importedNow && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-emerald-900">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 flex-shrink-0" />
            <span className="font-medium">
              Selected skills have been saved to your verified profile and factored into job match scores.
            </span>
          </div>
          <Link to="/jobs" className="font-semibold underline whitespace-nowrap">
            View updated job matches →
          </Link>
        </div>
      )}

      {/* Drag & Drop Upload Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`bg-surface p-6 sm:p-8 rounded-lg border-2 border-dashed transition-colors text-center space-y-3 ${
          dragging ? 'border-brand-600 bg-brand-50/40' : 'border-border-strong hover:border-brand-400'
        }`}
      >
        <div className="mx-auto w-10 h-10 rounded-md bg-subtle border border-border flex items-center justify-center text-brand-600">
          <Upload className="w-5 h-5" />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-semibold text-ink">
            Drop your PDF resume here, or browse from your computer
          </p>
          <p className="text-xs text-ink-muted">
            Digital PDF format up to 5 MB. Extracted skills are reviewed by you before saving.
          </p>
        </div>
        <div>
          <label className="cursor-pointer inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md text-xs font-semibold text-white bg-brand-600 hover:bg-brand-700 transition-colors">
            <span>{uploading ? 'Parsing PDF with PyMuPDF...' : 'Choose PDF File'}</span>
            <input
              type="file"
              accept=".pdf,application/pdf"
              disabled={uploading}
              onChange={handleFileInput}
              className="sr-only"
            />
          </label>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <SkeletonBlock className="h-64" />
          <SkeletonBlock className="h-80 lg:col-span-2" />
        </div>
      ) : resumes.length === 0 ? (
        <EmptyState
          icon={<FileText className="w-5 h-5" />}
          title="No resumes uploaded yet"
          description="Upload your first PDF resume above to inspect extracted skills and import them into your verified placement profile."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Uploaded Files List */}
          <div className="lg:col-span-4 space-y-3">
            <h2 className="text-sm font-bold text-ink">Uploaded Documents ({resumes.length})</h2>
            <div className="space-y-2">
              {resumes.map((r) => {
                const active = selectedResume?.id === r.id;
                return (
                  <div
                    key={r.id}
                    onClick={() => handleSelectResume(r)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSelectResume(r);
                      }
                    }}
                    className={`p-3.5 rounded-lg border cursor-pointer transition-colors flex items-center justify-between gap-2 ${
                      active
                        ? 'border-brand-600 bg-brand-50/40'
                        : 'border-border bg-surface hover:border-border-strong'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="p-2 rounded bg-subtle border border-border text-ink-secondary flex-shrink-0">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-ink truncate">{r.filename}</div>
                        <div className="text-[11px] text-ink-muted font-mono">
                          {(r.file_size_bytes / 1024).toFixed(1)} KB •{' '}
                          {new Date(r.uploaded_at).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteTarget(r);
                      }}
                      className="p-1.5 rounded text-ink-muted hover:text-rose-700 hover:bg-rose-50 transition-colors flex-shrink-0"
                      title="Delete resume"
                      aria-label={`Delete ${r.filename}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Parsed Layer Inspector */}
          <div className="lg:col-span-8">
            <div className="bg-surface p-6 rounded-lg border border-border space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border">
                <div>
                  <h2 className="text-base font-bold text-ink">Extracted Resume Entities</h2>
                  <p className="text-xs text-ink-muted mt-0.5">
                    {selectedResume?.filename} •{' '}
                    <span className="font-mono">{parsed?.raw_word_count ?? 0} words parsed</span>
                  </p>
                </div>
                {parsed && parsed.technical_skills.length > 0 && (
                  <Button
                    variant="primary"
                    size="sm"
                    loading={importing}
                    disabled={selectedSkillsToImport.length === 0}
                    onClick={handleImportSkills}
                    iconLeft={<PlusCircle className="w-3.5 h-3.5" />}
                  >
                    {importing
                      ? 'Importing...'
                      : `Import ${selectedSkillsToImport.length} Skill${
                          selectedSkillsToImport.length === 1 ? '' : 's'
                        }`}
                  </Button>
                )}
              </div>

              {parsed?.is_scanned ? (
                <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 text-amber-950 text-xs space-y-2">
                  <div className="flex items-center gap-2 font-bold">
                    <AlertTriangle className="w-4 h-4 text-amber-700" />
                    <span>Scanned or Image-Only PDF Detected</span>
                  </div>
                  <p className="leading-relaxed">{parsed.notes}</p>
                  <p className="text-amber-900">
                    PyMuPDF requires a selectable digital text layer. Re-export your resume as a
                    standard PDF from your editor, or add your skills directly in the{' '}
                    <Link to="/student/profile" className="font-semibold underline">
                      Profile tab
                    </Link>
                    .
                  </p>
                </div>
              ) : (
                <div className="space-y-6 text-xs">
                  {/* Contact Info */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-lg bg-canvas border border-border">
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                        Extracted Name
                      </span>
                      <div className="font-semibold text-ink text-sm mt-0.5">
                        {parsed?.name || 'Not detected'}
                      </div>
                    </div>
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                        Extracted Email
                      </span>
                      <div className="font-mono text-ink mt-0.5 truncate">
                        {parsed?.email || 'Not detected'}
                      </div>
                    </div>
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                        Extracted Phone
                      </span>
                      <div className="font-mono text-ink mt-0.5">
                        {parsed?.phone || 'Not detected'}
                      </div>
                    </div>
                  </div>

                  {/* Technical Skills Review */}
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-ink">
                          Technical Skills ({parsed?.technical_skills.length || 0})
                        </h3>
                        <p className="text-xs text-ink-muted">
                          Select skills to import into your verified student profile
                        </p>
                      </div>
                      {parsed && parsed.technical_skills.length > 0 && (
                        <div className="flex items-center gap-3 text-xs">
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedSkillsToImport(parsed.technical_skills)
                            }
                            className="text-brand-600 font-semibold hover:underline"
                          >
                            Select all
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedSkillsToImport([])}
                            className="text-ink-muted font-semibold hover:underline"
                          >
                            Clear
                          </button>
                        </div>
                      )}
                    </div>

                    {parsed?.technical_skills.length === 0 ? (
                      <p className="text-ink-muted italic">
                        No dictionary technical skills matched in this PDF.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {parsed?.technical_skills.map((skill, idx) => {
                          const isSelected = selectedSkillsToImport.includes(skill);
                          const alreadySaved = existingSkills.has(skill.trim().toLowerCase());
                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => toggleSkillSelect(skill)}
                              className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors inline-flex items-center gap-1.5 ${
                                isSelected
                                  ? 'bg-brand-600 text-white border-brand-600'
                                  : 'bg-surface text-ink-secondary border-border-strong hover:border-brand-400'
                              }`}
                            >
                              {isSelected && <Check className="w-3 h-3" />}
                              <span>{skill}</span>
                              {alreadySaved && (
                                <span
                                  className={`text-[10px] px-1 rounded ${
                                    isSelected
                                      ? 'bg-brand-700 text-brand-100'
                                      : 'bg-subtle text-ink-muted'
                                  }`}
                                >
                                  In profile
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Soft Skills */}
                  <div className="space-y-2">
                    <h3 className="text-sm font-bold text-ink">
                      Soft Skills ({parsed?.soft_skills.length || 0})
                    </h3>
                    {parsed?.soft_skills.length === 0 ? (
                      <p className="text-ink-muted italic">No soft skills identified.</p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {parsed?.soft_skills.map((skill, idx) => (
                          <Badge key={idx} tone="neutral">
                            {skill}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Education */}
                  <div className="space-y-2">
                    <h3 className="text-sm font-bold text-ink">Education Mentions</h3>
                    {parsed?.education.length === 0 ? (
                      <p className="text-ink-muted italic">No explicit degree lines matched.</p>
                    ) : (
                      <ul className="list-disc pl-5 space-y-1 text-ink-secondary">
                        {parsed?.education.map((edu, idx) => (
                          <li key={idx}>{edu}</li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Projects & Certifications */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-4 rounded-lg border border-border bg-canvas space-y-2">
                      <h4 className="font-semibold text-ink text-xs">Detected Projects</h4>
                      {parsed?.projects.length === 0 ? (
                        <p className="text-ink-muted italic">None detected</p>
                      ) : (
                        <ul className="space-y-1 text-ink-secondary list-disc pl-4">
                          {parsed?.projects.map((p, i) => (
                            <li key={i}>{p}</li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="p-4 rounded-lg border border-border bg-canvas space-y-2">
                      <h4 className="font-semibold text-ink text-xs">Certifications</h4>
                      {parsed?.certifications.length === 0 ? (
                        <p className="text-ink-muted italic">None detected</p>
                      ) : (
                        <ul className="space-y-1 text-ink-secondary list-disc pl-4">
                          {parsed?.certifications.map((c, i) => (
                            <li key={i}>{c}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title="Delete uploaded resume?"
        description={`This will permanently remove "${deleteTarget?.filename}" from your document vault. Skills already imported to your profile will remain intact.`}
        confirmLabel="Delete Resume"
      />
    </div>
  );
};
