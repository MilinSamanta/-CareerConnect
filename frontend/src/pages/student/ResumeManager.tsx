import React, { useState, useEffect } from 'react';
import { 
  uploadResumeApi, 
  getResumesApi, 
  applyExtractedSkillsApi, 
  deleteResumeApi 
} from '../../services/api';
import { Resume } from '../../types';
import { 
  Upload, 
  FileText, 
  CheckCircle2, 
  AlertCircle, 
  AlertTriangle, 
  Trash2, 
  PlusCircle
} from 'lucide-react';

export const ResumeManager: React.FC = () => {
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [selectedResume, setSelectedResume] = useState<Resume | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [selectedSkillsToImport, setSelectedSkillsToImport] = useState<string[]>([]);
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    loadResumes();
  }, []);

  const loadResumes = async () => {
    try {
      const data = await getResumesApi();
      setResumes(data);
      if (data.length > 0 && !selectedResume) {
        setSelectedResume(data[0]);
        if (data[0].parsed_data?.technical_skills) {
          setSelectedSkillsToImport(data[0].parsed_data.technical_skills);
        }
      }
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to load resume history.');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setError('Invalid file format. Please upload a PDF document.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('File exceeds maximum size limit of 5 MB.');
      return;
    }

    setError(null);
    setSuccess(null);
    setUploading(true);

    try {
      const newResume = await uploadResumeApi(file);
      setSuccess('Resume uploaded and parsed via PyMuPDF successfully.');
      await loadResumes();
      setSelectedResume(newResume);
      if (newResume.parsed_data?.technical_skills) {
        setSelectedSkillsToImport(newResume.parsed_data.technical_skills);
      }
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Error uploading and parsing PDF document.');
    } finally {
      setUploading(false);
      // Reset input
      e.target.value = '';
    }
  };

  const handleSelectResume = (r: Resume) => {
    setSelectedResume(r);
    if (r.parsed_data?.technical_skills) {
      setSelectedSkillsToImport(r.parsed_data.technical_skills);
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
    setSuccess(null);
    try {
      const res = await applyExtractedSkillsApi(selectedResume.id, selectedSkillsToImport);
      setSuccess(res.message);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to import skills into profile.');
    } finally {
      setImporting(false);
    }
  };

  const handleDeleteResume = async (resumeId: number) => {
    if (!confirm('Are you sure you want to delete this resume?')) return;
    try {
      await deleteResumeApi(resumeId);
      if (selectedResume?.id === resumeId) {
        setSelectedResume(null);
      }
      await loadResumes();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to delete resume.');
    }
  };

  const parsed = selectedResume?.parsed_data;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Resume Parser & Document Vault
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Upload PDF resumes to extract structured technical skills, education, and contact records via PyMuPDF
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

      {/* Upload Box */}
      <div className="bg-white p-6 rounded-lg border-2 border-dashed border-slate-300 hover:border-slate-400 transition-colors text-center">
        <Upload className="mx-auto h-8 w-8 text-slate-400" />
        <div className="mt-3">
          <label className="cursor-pointer inline-flex items-center px-4 py-2 rounded-md text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 transition-colors">
            <span>{uploading ? 'Processing PDF with PyMuPDF...' : 'Select PDF Resume'}</span>
            <input
              type="file"
              accept=".pdf"
              disabled={uploading}
              onChange={handleFileUpload}
              className="sr-only"
            />
          </label>
        </div>
        <p className="mt-2 text-[11px] text-slate-500">
          PDF format only. Maximum file size: 5 MB. Rule-based dictionary parsing extracts competencies deterministically.
        </p>
      </div>

      {/* Two Column Layout: Resume List on Left, Extracted Details on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Upload History */}
        <div className="space-y-4">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
            <FileText className="w-4 h-4 text-slate-600" />
            <span>Uploaded Documents</span>
          </h2>

          <div className="space-y-2">
            {resumes.length === 0 ? (
              <div className="p-6 bg-white rounded-md border border-slate-200 text-center text-xs text-slate-500">
                No resumes uploaded yet.
              </div>
            ) : (
              resumes.map((r) => (
                <div
                  key={r.id}
                  onClick={() => handleSelectResume(r)}
                  className={`p-3.5 rounded-md border cursor-pointer transition-colors flex items-center justify-between ${
                    selectedResume?.id === r.id
                      ? 'border-slate-900 bg-slate-50'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center space-x-2.5 overflow-hidden">
                    <FileText className="w-4 h-4 text-slate-500 flex-shrink-0" />
                    <div className="truncate">
                      <div className="text-xs font-bold text-slate-900 truncate">{r.filename}</div>
                      <div className="text-[10px] text-slate-500 font-mono">
                        {(r.file_size_bytes / 1024).toFixed(1)} KB • {new Date(r.uploaded_at).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteResume(r.id);
                    }}
                    className="p-1 text-slate-400 hover:text-rose-600 transition-colors"
                    title="Delete resume"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Column: Parsed Document Inspector */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white p-6 rounded-lg border border-slate-200 space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-base font-bold text-slate-900">Extracted Information Layer</h2>
                <p className="text-xs text-slate-500">
                  {selectedResume ? selectedResume.filename : 'No document selected'}
                </p>
              </div>
              {parsed && parsed.technical_skills.length > 0 && (
                <button
                  onClick={handleImportSkills}
                  disabled={importing || selectedSkillsToImport.length === 0}
                  className="inline-flex items-center px-3 py-1.5 rounded-md text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 transition-colors"
                >
                  <PlusCircle className="w-3.5 h-3.5 mr-1.5" />
                  {importing ? 'Importing...' : `Import ${selectedSkillsToImport.length} Selected Skills`}
                </button>
              )}
            </div>

            {!selectedResume ? (
              <div className="py-12 text-center text-xs text-slate-500">
                Upload or select a resume document to inspect extracted entities.
              </div>
            ) : parsed?.is_scanned ? (
              <div className="p-4 rounded-md bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-2">
                <div className="flex items-center gap-1.5 font-bold text-amber-950">
                  <AlertTriangle className="w-4 h-4 text-amber-700" />
                  <span>Scanned PDF Detected</span>
                </div>
                <p className="leading-relaxed">{parsed.notes}</p>
                <p className="text-[11px] text-amber-800">
                  PyMuPDF reads standard digital text layers. For image-only scans, please add your skills manually via the Profile tab or re-export a digital PDF from your word processor.
                </p>
              </div>
            ) : (
              <div className="space-y-6 text-xs text-slate-700">
                {/* Contact Entities */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-md bg-slate-50 border border-slate-200">
                  <div>
                    <span className="text-[10px] font-semibold uppercase text-slate-400">Extracted Name</span>
                    <div className="font-bold text-slate-900 text-sm mt-0.5">{parsed?.name || 'N/A'}</div>
                  </div>
                  <div>
                    <span className="text-[10px] font-semibold uppercase text-slate-400">Extracted Email</span>
                    <div className="font-mono text-slate-900 mt-0.5">{parsed?.email || 'N/A'}</div>
                  </div>
                  <div>
                    <span className="text-[10px] font-semibold uppercase text-slate-400">Extracted Phone</span>
                    <div className="font-mono text-slate-900 mt-0.5">{parsed?.phone || 'N/A'}</div>
                  </div>
                </div>

                {/* Technical Skills Section with Checkboxes */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 text-sm">
                      Identified Technical Skills ({parsed?.technical_skills.length || 0})
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Click tags to toggle import to profile
                    </span>
                  </div>

                  {parsed?.technical_skills.length === 0 ? (
                    <p className="text-slate-500 italic">No matching technical skills identified from dictionary catalog.</p>
                  ) : (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {parsed?.technical_skills.map((skill, idx) => {
                        const isSelected = selectedSkillsToImport.includes(skill);
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => toggleSkillSelect(skill)}
                            className={`px-2.5 py-1 rounded text-xs font-medium border transition-colors flex items-center gap-1.5 ${
                              isSelected
                                ? 'bg-slate-900 text-white border-slate-900'
                                : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
                            }`}
                          >
                            <span>{skill}</span>
                            {isSelected && <CheckCircle2 className="w-3 h-3 text-slate-300" />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Soft Skills Section */}
                <div className="space-y-2">
                  <span className="font-bold text-slate-900 text-sm">
                    Identified Soft Skills ({parsed?.soft_skills.length || 0})
                  </span>
                  {parsed?.soft_skills.length === 0 ? (
                    <p className="text-slate-500 italic">No specific soft skills identified.</p>
                  ) : (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {parsed?.soft_skills.map((skill, idx) => (
                        <span key={idx} className="px-2.5 py-1 bg-slate-100 text-slate-700 rounded text-xs border border-slate-200 font-medium">
                          {skill}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Education Section */}
                <div className="space-y-2">
                  <span className="font-bold text-slate-900 text-sm">Extracted Education Mentions</span>
                  {parsed?.education.length === 0 ? (
                    <p className="text-slate-500 italic">No explicit degree lines matched.</p>
                  ) : (
                    <ul className="list-disc pl-5 space-y-1 text-slate-700">
                      {parsed?.education.map((edu, idx) => (
                        <li key={idx} className="font-medium">{edu}</li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Projects & Certifications */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <div className="p-4 rounded-md border border-slate-200 bg-white space-y-2">
                    <span className="font-bold text-slate-900 text-xs block">Key Project Titles</span>
                    {parsed?.projects.length === 0 ? (
                      <p className="text-slate-400 italic">None detected</p>
                    ) : (
                      <ul className="space-y-1 text-[11px] text-slate-600 list-disc pl-4">
                        {parsed?.projects.map((p, i) => (
                          <li key={i}>{p}</li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="p-4 rounded-md border border-slate-200 bg-white space-y-2">
                    <span className="font-bold text-slate-900 text-xs block">Certifications / Licenses</span>
                    {parsed?.certifications.length === 0 ? (
                      <p className="text-slate-400 italic">None detected</p>
                    ) : (
                      <ul className="space-y-1 text-[11px] text-slate-600 list-disc pl-4">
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
    </div>
  );
};
