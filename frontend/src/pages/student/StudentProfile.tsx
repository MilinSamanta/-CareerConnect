import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  getStudentProfileApi,
  updateStudentProfileApi,
  addStudentSkillApi,
  removeStudentSkillApi,
} from '../../services/api';
import { Skill, StudentProfile as StudentProfileType } from '../../types';
import { useToast } from '../../context/ToastContext';
import { User, Award, AlertCircle, Plus, Trash2, Save, ArrowRight } from 'lucide-react';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { SkeletonBlock } from '../../components/ui/Skeleton';

const SKILL_GROUPS: Array<{ key: string; label: string }> = [
  { key: 'technical', label: 'Technical Competencies' },
  { key: 'tool', label: 'Developer Tools & Platforms' },
  { key: 'soft', label: 'Soft & Communication Skills' },
];

export const StudentProfile: React.FC = () => {
  const { showToast } = useToast();
  const [profile, setProfile] = useState<StudentProfileType | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form fields
  const [phone, setPhone] = useState('');
  const [collegeName, setCollegeName] = useState('');
  const [department, setDepartment] = useState('');
  const [graduationYear, setGraduationYear] = useState<number>(2026);
  const [cgpa, setCgpa] = useState<string>('');
  const [bio, setBio] = useState('');

  // Add skill state
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillType, setNewSkillType] = useState('technical');
  const [newProficiency, setNewProficiency] = useState('intermediate');
  const [addingSkill, setAddingSkill] = useState(false);
  const [removingId, setRemovingId] = useState<number | null>(null);

  const loadProfile = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getStudentProfileApi();
      setProfile(data);
      setPhone(data.phone_number || '');
      setCollegeName(data.college_name || '');
      setDepartment(data.department || '');
      setGraduationYear(data.graduation_year || 2026);
      setCgpa(data.cgpa !== undefined && data.cgpa !== null ? data.cgpa.toString() : '');
      setBio(data.bio || '');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to load academic profile.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (cgpa.trim() !== '') {
      const val = parseFloat(cgpa);
      if (Number.isNaN(val) || val < 0 || val > 10) {
        setError('CGPA must be a valid number between 0.00 and 10.00.');
        return;
      }
    }

    setSaving(true);
    try {
      const parsedCgpa = cgpa.trim() !== '' ? parseFloat(cgpa) : undefined;
      const updated = await updateStudentProfileApi({
        phone_number: phone.trim(),
        college_name: collegeName.trim(),
        department: department.trim(),
        graduation_year: graduationYear,
        cgpa: parsedCgpa,
        bio: bio.trim(),
      });
      setProfile(updated);
      showToast('Academic profile saved successfully.', 'success');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Error saving profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSkillName.trim()) return;
    setAddingSkill(true);
    setError(null);
    try {
      const added = await addStudentSkillApi({
        skill_name: newSkillName.trim(),
        skill_type: newSkillType,
        proficiency_level: newProficiency,
      });
      setProfile((prev) =>
        prev ? { ...prev, skills: [...prev.skills, added] } : prev
      );
      setNewSkillName('');
      showToast(`Added "${added.skill_name}" to verified skills.`, 'success');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Could not add skill.');
    } finally {
      setAddingSkill(false);
    }
  };

  const handleRemoveSkill = async (skill: Skill) => {
    setRemovingId(skill.id);
    setError(null);
    try {
      await removeStudentSkillApi(skill.id);
      setProfile((prev) =>
        prev ? { ...prev, skills: prev.skills.filter((s) => s.id !== skill.id) } : prev
      );
      showToast(`Removed "${skill.skill_name}".`, 'info');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to remove skill.');
    } finally {
      setRemovingId(null);
    }
  };

  const groupedSkills = useMemo(() => {
    const skills = profile?.skills || [];
    return SKILL_GROUPS.map((g) => ({
      ...g,
      items: skills.filter((s) => (s.skill_type || 'technical') === g.key),
    }));
  }, [profile?.skills]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <SkeletonBlock className="h-20 w-full" />
        <SkeletonBlock className="h-96 w-full" />
        <SkeletonBlock className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <PageHeader
        eyebrow="Candidate Profile"
        title="Academic Record & Skill Inventory"
        description="Maintain accurate institutional details and verify the competencies used for deterministic job compatibility scoring."
        actions={
          <Link to="/student/resumes">
            <Button variant="outline" size="sm" iconRight={<ArrowRight className="w-3.5 h-3.5" />}>
              Import from Resume PDF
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

      {/* Institutional Credentials Card */}
      <section className="bg-surface p-6 rounded-lg border border-border space-y-6">
        <div className="flex items-center justify-between pb-4 border-b border-border">
          <h2 className="text-base font-bold text-ink flex items-center gap-2">
            <User className="w-4 h-4 text-brand-600" />
            <span>Institutional Credentials</span>
          </h2>
          <Badge tone={profile?.has_resume ? 'success' : 'warning'}>
            {profile?.has_resume ? 'Resume On File' : 'No Resume Uploaded'}
          </Badge>
        </div>

        <form onSubmit={handleProfileSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1.5">Full Name</label>
              <input
                type="text"
                disabled
                value={profile?.full_name || ''}
                className="w-full px-3 py-2 text-sm rounded-md border border-border bg-subtle text-ink-secondary cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1.5">
                Institutional Email
              </label>
              <input
                type="email"
                disabled
                value={profile?.email || ''}
                className="w-full px-3 py-2 text-sm rounded-md border border-border bg-subtle text-ink-secondary cursor-not-allowed font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="prof-phone" className="block text-xs font-semibold text-ink mb-1.5">
                Contact Phone
              </label>
              <input
                id="prof-phone"
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 9876543210"
                className="w-full px-3 py-2 text-sm rounded-md border border-border-strong bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
              />
            </div>

            <div>
              <label htmlFor="prof-dept" className="block text-xs font-semibold text-ink mb-1.5">
                Department
              </label>
              <input
                id="prof-dept"
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="Computer Science & Engineering"
                className="w-full px-3 py-2 text-sm rounded-md border border-border-strong bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
              />
            </div>

            <div>
              <label htmlFor="prof-cgpa" className="block text-xs font-semibold text-ink mb-1.5">
                Cumulative CGPA (0–10)
              </label>
              <input
                id="prof-cgpa"
                type="number"
                step="0.01"
                min="0"
                max="10"
                value={cgpa}
                onChange={(e) => setCgpa(e.target.value)}
                placeholder="8.50"
                className="w-full px-3 py-2 text-sm rounded-md border border-border-strong bg-surface text-ink font-mono focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-college" className="block text-xs font-semibold text-ink mb-1.5">
                College / Institution
              </label>
              <input
                id="prof-college"
                type="text"
                value={collegeName}
                onChange={(e) => setCollegeName(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-md border border-border-strong bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
              />
            </div>

            <div>
              <label htmlFor="prof-gradyear" className="block text-xs font-semibold text-ink mb-1.5">
                Graduation Year
              </label>
              <input
                id="prof-gradyear"
                type="number"
                min={2020}
                max={2035}
                value={graduationYear}
                onChange={(e) => setGraduationYear(parseInt(e.target.value, 10) || 2026)}
                className="w-full px-3 py-2 text-sm rounded-md border border-border-strong bg-surface text-ink font-mono focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
              />
            </div>
          </div>

          <div>
            <label htmlFor="prof-bio" className="block text-xs font-semibold text-ink mb-1.5">
              Professional Summary
            </label>
            <textarea
              id="prof-bio"
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Concise summary of engineering focus areas, coursework, and target roles."
              className="w-full px-3 py-2 text-sm rounded-md border border-border-strong bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
            />
          </div>

          <div className="flex justify-end pt-2">
            <Button
              type="submit"
              variant="primary"
              size="md"
              loading={saving}
              iconLeft={<Save className="w-4 h-4" />}
            >
              {saving ? 'Saving Changes...' : 'Save Profile Changes'}
            </Button>
          </div>
        </form>
      </section>

      {/* Verified Skill Inventory */}
      <section className="bg-surface p-6 rounded-lg border border-border space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-border">
          <div>
            <h2 className="text-base font-bold text-ink flex items-center gap-2">
              <Award className="w-4 h-4 text-brand-600" />
              <span>Verified Skill Inventory</span>
            </h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Used deterministically to compute your match overlap against active job requirements
            </p>
          </div>
          <Badge tone="brand" className="font-mono">
            {profile?.skills.length || 0} Skills Registered
          </Badge>
        </div>

        {/* Add Skill Form */}
        <form
          onSubmit={handleAddSkill}
          className="grid grid-cols-1 sm:grid-cols-12 gap-3 p-4 rounded-lg bg-canvas border border-border"
        >
          <div className="sm:col-span-5">
            <input
              type="text"
              required
              placeholder="Add competency (e.g. TypeScript, Docker, SQL)"
              value={newSkillName}
              onChange={(e) => setNewSkillName(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-md border border-border-strong bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
            />
          </div>
          <div className="sm:col-span-3">
            <select
              value={newSkillType}
              onChange={(e) => setNewSkillType(e.target.value)}
              aria-label="Skill category"
              className="w-full px-3 py-2 text-sm rounded-md border border-border-strong bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
            >
              <option value="technical">Technical</option>
              <option value="tool">Developer Tool</option>
              <option value="soft">Soft Skill</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <select
              value={newProficiency}
              onChange={(e) => setNewProficiency(e.target.value)}
              aria-label="Proficiency level"
              className="w-full px-3 py-2 text-sm rounded-md border border-border-strong bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
            >
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <Button
              type="submit"
              variant="primary"
              size="md"
              loading={addingSkill}
              iconLeft={<Plus className="w-4 h-4" />}
              className="w-full"
            >
              Add
            </Button>
          </div>
        </form>

        {/* Grouped Skills */}
        {!profile?.skills.length ? (
          <p className="text-sm text-ink-muted text-center py-6">
            No skills registered yet. Add competencies above or import them from a PDF resume.
          </p>
        ) : (
          <div className="space-y-5">
            {groupedSkills
              .filter((g) => g.items.length > 0)
              .map((group) => (
                <div key={group.key} className="space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    {group.label} ({group.items.length})
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {group.items.map((s) => (
                      <div
                        key={s.id}
                        className="pl-3 pr-2 py-1.5 rounded-md border border-border bg-canvas flex items-center gap-2 text-xs"
                      >
                        <span className="font-semibold text-ink">{s.skill_name}</span>
                        <span className="text-[10px] uppercase tracking-wider text-ink-muted bg-surface px-1.5 py-0.5 rounded border border-border">
                          {s.proficiency_level}
                        </span>
                        <button
                          type="button"
                          disabled={removingId === s.id}
                          onClick={() => handleRemoveSkill(s)}
                          className="p-0.5 text-ink-muted hover:text-rose-700 transition-colors disabled:opacity-40"
                          aria-label={`Remove ${s.skill_name}`}
                          title="Remove skill"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
          </div>
        )}
      </section>
    </div>
  );
};
