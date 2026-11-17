import React, { useState, useEffect } from 'react';
import { 
  getStudentProfileApi, 
  updateStudentProfileApi, 
  addStudentSkillApi, 
  removeStudentSkillApi 
} from '../../services/api';
import { StudentProfile as StudentProfileType } from '../../types';
import { 
  User, 
  Award, 
  CheckCircle2, 
  AlertCircle, 
  Plus, 
  Trash2, 
  Save 
} from 'lucide-react';

export const StudentProfile: React.FC = () => {
  const [profile, setProfile] = useState<StudentProfileType | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Form states
  const [phone, setPhone] = useState('');
  const [collegeName, setCollegeName] = useState('');
  const [department, setDepartment] = useState('');
  const [graduationYear, setGraduationYear] = useState<number>(2026);
  const [cgpa, setCgpa] = useState<string>('');
  const [bio, setBio] = useState('');

  // Add skill state
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillType, setNewSkillType] = useState('technical');
  const [addingSkill, setAddingSkill] = useState(false);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    setLoading(true);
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
      setError(err.response?.data?.detail || 'Failed to load profile.');
    } finally {
      setLoading(false);
    }
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const parsedCgpa = cgpa ? parseFloat(cgpa) : undefined;
      const updated = await updateStudentProfileApi({
        phone_number: phone.trim(),
        college_name: collegeName.trim(),
        department: department.trim(),
        graduation_year: graduationYear,
        cgpa: parsedCgpa,
        bio: bio.trim(),
      });
      setProfile(updated);
      setSuccess('Profile details successfully updated.');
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
    setSuccess(null);
    try {
      await addStudentSkillApi({
        skill_name: newSkillName.trim(),
        skill_type: newSkillType,
        proficiency_level: 'intermediate',
      });
      setNewSkillName('');
      await loadProfile();
      setSuccess('Skill successfully added to verified profile.');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Could not add skill.');
    } finally {
      setAddingSkill(false);
    }
  };

  const handleRemoveSkill = async (skillId: number) => {
    try {
      await removeStudentSkillApi(skillId);
      await loadProfile();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to delete skill.');
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <div className="inline-block w-8 h-8 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
        <p className="mt-3 text-xs text-slate-500 font-medium">Loading academic profile...</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Student Professional Profile
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Manage your verified academic records, contact information, and technical skill inventory
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-md bg-rose-50 border border-rose-200 flex items-start space-x-2 text-xs text-rose-800">
          <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-3.5 rounded-md bg-emerald-50 border border-emerald-200 flex items-start space-x-2 text-xs text-emerald-800">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
          <span>{success}</span>
        </div>
      )}

      {/* Profile Form Card */}
      <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm space-y-6">
        <h2 className="text-base font-bold text-slate-900 pb-3 border-b border-slate-100 flex items-center gap-2">
          <User className="w-4 h-4 text-slate-600" />
          <span>Institutional Credentials</span>
        </h2>

        <form onSubmit={handleProfileSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Full Name
              </label>
              <input
                type="text"
                disabled
                value={profile?.full_name || ''}
                className="w-full px-3 py-2 text-sm rounded-md border border-slate-200 bg-slate-50 text-slate-600 cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Email Address
              </label>
              <input
                type="email"
                disabled
                value={profile?.email || ''}
                className="w-full px-3 py-2 text-sm rounded-md border border-slate-200 bg-slate-50 text-slate-600 cursor-not-allowed font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Contact Phone
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 9876543210"
                className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 focus:outline-none focus:ring-1 focus:ring-slate-900 transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Department
              </label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="Computer Science & Engineering"
                className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 focus:outline-none focus:ring-1 focus:ring-slate-900 transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Cumulative CGPA
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="10"
                value={cgpa}
                onChange={(e) => setCgpa(e.target.value)}
                placeholder="8.50"
                className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 focus:outline-none focus:ring-1 focus:ring-slate-900 transition-colors"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                College / Institution
              </label>
              <input
                type="text"
                value={collegeName}
                onChange={(e) => setCollegeName(e.target.value)}
                placeholder="National Institute of Technology"
                className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 focus:outline-none focus:ring-1 focus:ring-slate-900 transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Graduation Year
              </label>
              <input
                type="number"
                value={graduationYear}
                onChange={(e) => setGraduationYear(parseInt(e.target.value) || 2026)}
                className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 focus:outline-none focus:ring-1 focus:ring-slate-900 transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Professional Biography
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Brief summary of engineering interests, primary tools, and target career paths."
              className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 focus:outline-none focus:ring-1 focus:ring-slate-900 transition-colors"
            />
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center px-4 py-2 rounded-md text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 transition-colors disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5 mr-1.5" />
              {saving ? 'Saving...' : 'Save Profile Changes'}
            </button>
          </div>
        </form>
      </div>

      {/* Verified Skills Inventory Card */}
      <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm space-y-6">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Award className="w-4 h-4 text-slate-600" />
              <span>Verified Skill Inventory</span>
            </h2>
            <p className="text-xs text-slate-500">
              Skills used by the deterministic algorithm to calculate compatibility against active jobs
            </p>
          </div>
          <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
            {profile?.skills.length || 0} Registered Skills
          </span>
        </div>

        {/* Add Skill Form */}
        <form onSubmit={handleAddSkill} className="flex flex-col sm:flex-row items-center gap-3">
          <input
            type="text"
            required
            placeholder="Add new skill (e.g. Python, Docker, React)"
            value={newSkillName}
            onChange={(e) => setNewSkillName(e.target.value)}
            className="flex-1 w-full px-3 py-2 text-xs rounded-md border border-slate-300 focus:outline-none focus:ring-1 focus:ring-slate-900 transition-colors"
          />
          <select
            value={newSkillType}
            onChange={(e) => setNewSkillType(e.target.value)}
            className="w-full sm:w-40 px-3 py-2 text-xs rounded-md border border-slate-300 bg-white focus:outline-none focus:ring-1 focus:ring-slate-900 transition-colors"
          >
            <option value="technical">Technical</option>
            <option value="soft">Soft Skill</option>
            <option value="tool">Developer Tool</option>
          </select>
          <button
            type="submit"
            disabled={addingSkill}
            className="w-full sm:w-auto inline-flex items-center justify-center px-4 py-2 rounded-md text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 transition-colors disabled:opacity-50"
          >
            <Plus className="w-3.5 h-3.5 mr-1" />
            {addingSkill ? 'Adding...' : 'Add Skill'}
          </button>
        </form>

        {/* Skills List */}
        <div className="pt-2">
          {profile?.skills.length === 0 ? (
            <p className="text-xs text-slate-500 italic py-4 text-center">
              No skills registered yet. Add skills above or upload your PDF resume in the Resume tab to extract them automatically.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {profile?.skills.map((s) => (
                <div
                  key={s.id}
                  className="px-2.5 py-1.5 rounded-md border border-slate-200 bg-slate-50 flex items-center space-x-2 text-xs font-medium text-slate-800"
                >
                  <span>{s.skill_name}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveSkill(s.id)}
                    className="text-slate-400 hover:text-rose-600 transition-colors"
                    title="Remove skill"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
