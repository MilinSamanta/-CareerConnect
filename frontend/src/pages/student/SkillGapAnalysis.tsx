import React, { useState, useEffect } from 'react';
import { getSkillGapAnalysisApi } from '../../services/api';
import { SkillGapAnalysisResponse } from '../../types';
import { 
  BookOpen, 
  ExternalLink, 
  TrendingUp 
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

export const SkillGapAnalysis: React.FC = () => {
  const [data, setData] = useState<SkillGapAnalysisResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadGapAnalysis();
  }, []);

  const loadGapAnalysis = async () => {
    setLoading(true);
    try {
      const res = await getSkillGapAnalysisApi();
      setData(res);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to generate skill gap diagnostic.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <div className="inline-block w-8 h-8 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
        <p className="mt-3 text-xs text-slate-500 font-medium">Computing market skill diagnostics...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="p-4 rounded-md bg-rose-50 border border-rose-200 text-rose-800 text-xs">
          {error || 'Unable to retrieve skill gap information.'}
        </div>
      </div>
    );
  }

  const chartData = data.market_in_demand_skills.slice(0, 8).map((s) => ({
    name: s.skill_name,
    frequency: s.frequency_count,
    percentage: s.percentage_of_jobs,
  }));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Deterministic Skill Gap Diagnostic
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Compares your verified competencies against aggregated skill requirements from active recruitment drives
        </p>
      </div>

      {/* Top 3-Column Diagnostic Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Verified Candidate Skills
            </span>
            <span className="text-xs font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
              {data.student_verified_skills.length}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto pt-1">
            {data.student_verified_skills.length === 0 ? (
              <p className="text-xs text-slate-400 italic">No skills registered in profile.</p>
            ) : (
              data.student_verified_skills.map((s, i) => (
                <span key={i} className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-800 border border-slate-200">
                  {s}
                </span>
              ))
            )}
          </div>
        </div>

        <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Missing Critical Skills
            </span>
            <span className="text-xs font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
              {data.missing_critical_skills.length}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto pt-1">
            {data.missing_critical_skills.length === 0 ? (
              <p className="text-xs text-emerald-700 font-medium">All in-demand skills are covered in your profile.</p>
            ) : (
              data.missing_critical_skills.map((s, i) => (
                <span key={i} className="px-2 py-0.5 rounded text-[11px] font-medium bg-rose-50 text-rose-800 border border-rose-200">
                  {s}
                </span>
              ))
            )}
          </div>
        </div>

        <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-sm space-y-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 block">
            Methodology Notice
          </span>
          <p className="text-xs text-slate-600 leading-relaxed">
            Market frequency metrics are generated deterministically by aggregating required skill constraints from active campus job descriptions. Recommended learning roadmaps point strictly to official, free documentation.
          </p>
        </div>
      </div>

      {/* Market In-Demand Skills Chart & Table */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-slate-600" />
            <span>Campus Market Skill Demand Frequency</span>
          </h2>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} angle={-25} textAnchor="end" />
                <YAxis tick={{ fontSize: 10, fill: '#64748b' }} allowDecimals={false} />
                <Tooltip contentStyle={{ fontSize: '11px', borderRadius: '4px', border: '1px solid #cbd5e1' }} />
                <Bar dataKey="frequency" fill="#0f172a" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recommended Official Learning Roadmaps */}
        <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-slate-600" />
            <span>Curated Documentation Roadmaps</span>
          </h2>

          <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
            {data.recommended_roadmaps.length === 0 ? (
              <p className="text-xs text-slate-500 italic py-8 text-center">
                No critical gaps detected. Your profile aligns with current campus postings.
              </p>
            ) : (
              data.recommended_roadmaps.map((r, idx) => (
                <div key={idx} className="p-3.5 rounded-md border border-slate-200 bg-slate-50 flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-slate-900">{r.skill_name}</span>
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-white border border-slate-200 text-slate-600">
                        {r.category}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 leading-snug">{r.learning_guide}</p>
                  </div>
                  <a
                    href={r.documentation_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-1.5 rounded border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 transition-colors flex-shrink-0"
                    title="Open official documentation"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
