import React, { useEffect, useState } from 'react';
import { getAdminStudentDetailApi } from '../../services/api';
import { AdminStudentDetail } from '../../types';
import {
  Mail,
  Phone,
  School,
  GraduationCap,
  FileText,
  Award,
  Layers,
  AlertCircle,
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Badge } from '../ui/Badge';
import { StatusBadge } from '../ui/StatusBadge';
import { SkeletonBlock } from '../ui/Skeleton';

interface StudentDetailModalProps {
  studentId: number | null;
  onClose: () => void;
}

export const StudentDetailModal: React.FC<StudentDetailModalProps> = ({ studentId, onClose }) => {
  const [detail, setDetail] = useState<AdminStudentDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!studentId) {
      setDetail(null);
      return;
    }
    setLoading(true);
    setError(null);
    getAdminStudentDetailApi(studentId)
      .then((res) => setDetail(res))
      .catch((err: any) =>
        setError(err.response?.data?.detail || 'Failed to load student details.')
      )
      .finally(() => setLoading(false));
  }, [studentId]);

  return (
    <Modal
      open={studentId !== null}
      onClose={onClose}
      title={detail?.full_name || 'Candidate Profile'}
      subtitle={detail ? `${detail.department} • Class of ${detail.graduation_year || 'N/A'}` : undefined}
      maxWidthClass="max-w-2xl"
    >
      {loading ? (
        <div className="space-y-4">
          <SkeletonBlock className="h-24 w-full" />
          <SkeletonBlock className="h-32 w-full" />
          <SkeletonBlock className="h-32 w-full" />
        </div>
      ) : error ? (
        <div className="p-4 rounded-md bg-rose-50 border border-rose-200 flex items-center gap-2 text-xs text-rose-900">
          <AlertCircle className="w-4 h-4 text-rose-700" />
          <span>{error}</span>
        </div>
      ) : detail ? (
        <div className="space-y-6 text-xs">
          {/* Contact & Academic Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-lg bg-canvas border border-border">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-ink-secondary">
                <Mail className="w-3.5 h-3.5 text-ink-muted" />
                <span className="font-mono text-ink">{detail.email}</span>
              </div>
              <div className="flex items-center gap-2 text-ink-secondary">
                <Phone className="w-3.5 h-3.5 text-ink-muted" />
                <span className="font-mono">{detail.phone_number || 'Phone not provided'}</span>
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-ink-secondary">
                <School className="w-3.5 h-3.5 text-ink-muted" />
                <span className="text-ink font-medium">{detail.college_name}</span>
              </div>
              <div className="flex items-center gap-2 text-ink-secondary">
                <GraduationCap className="w-3.5 h-3.5 text-ink-muted" />
                <span className="font-mono font-semibold text-ink">
                  {detail.cgpa ? `${detail.cgpa} CGPA` : 'CGPA not set'}
                </span>
              </div>
            </div>
          </div>

          {detail.bio && (
            <div className="space-y-1">
              <h3 className="font-semibold text-ink uppercase tracking-wider text-[11px]">
                Candidate Summary
              </h3>
              <p className="text-ink-secondary leading-relaxed text-sm">{detail.bio}</p>
            </div>
          )}

          {/* Verified Skills */}
          <div className="space-y-2">
            <h3 className="font-semibold text-ink flex items-center gap-1.5 text-sm">
              <Award className="w-4 h-4 text-brand-600" />
              <span>Verified Skills ({detail.skills.length})</span>
            </h3>
            {detail.skills.length === 0 ? (
              <p className="text-ink-muted italic">No skills registered yet.</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {detail.skills.map((s) => (
                  <Badge key={s.id} tone="neutral">
                    {s.skill_name}
                  </Badge>
                ))}
              </div>
            )}
          </div>

          {/* Resumes */}
          <div className="space-y-2">
            <h3 className="font-semibold text-ink flex items-center gap-1.5 text-sm">
              <FileText className="w-4 h-4 text-brand-600" />
              <span>Uploaded Resumes ({detail.resumes.length})</span>
            </h3>
            {detail.resumes.length === 0 ? (
              <p className="text-ink-muted italic">No resume uploaded.</p>
            ) : (
              <div className="space-y-1.5">
                {detail.resumes.map((r) => (
                  <div
                    key={r.id}
                    className="px-3 py-2 rounded border border-border bg-canvas flex items-center justify-between"
                  >
                    <span className="font-medium text-ink">{r.filename}</span>
                    <span className="font-mono text-ink-muted">
                      {(r.file_size_bytes / 1024).toFixed(1)} KB •{' '}
                      {new Date(r.uploaded_at).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Applications */}
          <div className="space-y-2">
            <h3 className="font-semibold text-ink flex items-center gap-1.5 text-sm">
              <Layers className="w-4 h-4 text-brand-600" />
              <span>Drive Applications ({detail.applications.length})</span>
            </h3>
            {detail.applications.length === 0 ? (
              <p className="text-ink-muted italic">No applications submitted yet.</p>
            ) : (
              <div className="divide-y divide-border border border-border rounded-lg overflow-hidden">
                {detail.applications.map((a) => (
                  <div
                    key={a.id}
                    className="px-3.5 py-2.5 bg-surface flex flex-wrap items-center justify-between gap-2"
                  >
                    <div>
                      <div className="font-semibold text-ink">{a.job_title}</div>
                      <div className="text-ink-muted">
                        {a.company_name} • {a.match_percentage}% match
                      </div>
                    </div>
                    <StatusBadge status={a.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : null}
    </Modal>
  );
};
