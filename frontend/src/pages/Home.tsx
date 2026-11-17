import React, { useEffect, useState } from 'react';
import { 
  Activity, 
  CheckCircle2, 
  XCircle, 
  Server, 
  Layers, 
  FileText, 
  Target, 
  Sparkles,
  ArrowRight,
  Database,
  Code2
} from 'lucide-react';
import { checkHealth } from '../services/api';
import { HealthCheckResponse } from '../types';

export const Home: React.FC = () => {
  const [health, setHealth] = useState<HealthCheckResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [lastChecked, setLastChecked] = useState<string>('');

  const fetchHealth = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await checkHealth();
      setHealth(data);
      setLastChecked(new Date().toLocaleTimeString());
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Failed to reach FastAPI backend');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHealth();
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      {/* Hero Section */}
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-semibold">
          <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
          <span>Day 1 Architecture & Foundation Milestone</span>
        </div>
        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900">
          Career<span className="text-indigo-600">Connect</span> Platform
        </h1>
        <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
          AI-Powered Career and Placement Management System designed for college placement cells,
          helping students bridge skill gaps, parse resumes, and match with campus opportunities.
        </p>
      </div>

      {/* Backend Live Integration Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-6 border-b border-slate-100 gap-4">
          <div className="flex items-center space-x-3">
            <div className={`p-3 rounded-xl ${health ? 'bg-emerald-50 text-emerald-600' : error ? 'bg-rose-50 text-rose-600' : 'bg-slate-100 text-slate-500'}`}>
              <Server className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">FastAPI Backend Connection Status</h2>
              <p className="text-sm text-slate-500">Live communication test between React (Port 5173) and FastAPI (Port 8000)</p>
            </div>
          </div>
          <button
            onClick={fetchHealth}
            disabled={loading}
            className="inline-flex items-center px-4 py-2 border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors disabled:opacity-50"
          >
            <Activity className={`w-4 h-4 mr-2 text-indigo-600 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Pinging API...' : 'Test Connection'}
          </button>
        </div>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-slate-50 rounded-xl p-5 border border-slate-100">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Endpoint Status</span>
            <div className="mt-2 flex items-center space-x-2">
              {health ? (
                <>
                  <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                  <span className="text-lg font-bold text-emerald-700 uppercase">{health.status}</span>
                </>
              ) : error ? (
                <>
                  <XCircle className="w-5 h-5 text-rose-500" />
                  <span className="text-lg font-bold text-rose-700">Offline</span>
                </>
              ) : (
                <span className="text-lg font-bold text-slate-500">Connecting...</span>
              )}
            </div>
            <p className="mt-1 text-xs text-slate-500">GET /api/health</p>
          </div>

          <div className="bg-slate-50 rounded-xl p-5 border border-slate-100">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Environment & Version</span>
            <div className="mt-2 text-slate-800 font-bold text-lg">
              {health ? `${health.app_name} v${health.version}` : '—'}
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Environment: <span className="font-semibold text-slate-700">{health?.environment || 'unknown'}</span>
            </p>
          </div>

          <div className="bg-slate-50 rounded-xl p-5 border border-slate-100">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Database Engine</span>
            <div className="mt-2 flex items-center space-x-2">
              <Database className="w-4 h-4 text-indigo-500" />
              <span className="text-slate-800 font-bold text-base">
                {health?.database || 'PostgreSQL Engine'}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Last probe: {lastChecked || 'Just now'}
            </p>
          </div>
        </div>

        {error && (
          <div className="mt-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
            <p className="font-semibold">Connection Alert:</p>
            <p className="mt-1 text-xs text-rose-700">{error}</p>
            <p className="mt-2 text-xs text-rose-600">Ensure the Uvicorn server is running on <code className="bg-rose-100 px-1 py-0.5 rounded">http://localhost:8000</code>.</p>
          </div>
        )}
      </div>

      {/* Architecture Modules Blueprint */}
      <div className="space-y-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">System Architecture Modules</h2>
          <p className="text-sm text-slate-500">Planned modular engineering roadmap for the 14-day development sprint</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 hover:border-indigo-200 transition-colors shadow-sm space-y-3">
            <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
              <Code2 className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 text-base">Authentication & RBAC</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              JWT token-based auth with secure password hashing. Role-based separation for Students and Placement Officers.
            </p>
            <div className="pt-2 text-[11px] font-semibold text-blue-600 flex items-center gap-1">
              <span>Ready for Day 2</span> <ArrowRight className="w-3 h-3" />
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 hover:border-indigo-200 transition-colors shadow-sm space-y-3">
            <div className="h-10 w-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
              <FileText className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 text-base">PyMuPDF Resume Parser</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Automated PDF text extraction, rule-based skill dictionaries, contact info, and education parsing.
            </p>
            <div className="pt-2 text-[11px] font-semibold text-indigo-600 flex items-center gap-1">
              <span>Planned Day 3-4</span> <ArrowRight className="w-3 h-3" />
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 hover:border-indigo-200 transition-colors shadow-sm space-y-3">
            <div className="h-10 w-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
              <Target className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 text-base">Job Matching & Gaps</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Deterministic skill overlap percentage, missing competencies identification, and learning roadmap generation.
            </p>
            <div className="pt-2 text-[11px] font-semibold text-purple-600 flex items-center gap-1">
              <span>Planned Day 5-6</span> <ArrowRight className="w-3 h-3" />
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 hover:border-indigo-200 transition-colors shadow-sm space-y-3">
            <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
              <Layers className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 text-base">Placement Tracker</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              State-machine application workflow (Applied to Selected), company management, and administrative analytics.
            </p>
            <div className="pt-2 text-[11px] font-semibold text-emerald-600 flex items-center gap-1">
              <span>Planned Day 7-8</span> <ArrowRight className="w-3 h-3" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
