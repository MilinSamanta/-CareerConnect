import React, { useEffect, useState } from 'react';
import { 
  Activity, 
  CheckCircle2, 
  XCircle, 
  Server, 
  Layers, 
  FileText, 
  Target, 
  ArrowRight,
  Database,
  Code2,
  Terminal,
  ShieldAlert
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
      {/* Header Section */}
      <div className="max-w-3xl space-y-3">
        <div className="inline-flex items-center space-x-2 px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200 text-slate-800 text-xs font-medium">
          <Terminal className="w-3.5 h-3.5 text-slate-600" />
          <span>Institutional Placement Management System</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
          CareerConnect Deployment & System Diagnostics
        </h1>
        <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
          Centralized placement management platform for college placement cells. It administers candidate profiles, parses resume documents, executes deterministic skill gap analysis, and tracks recruitment workflows.
        </p>
      </div>

      {/* Backend Live Integration Card */}
      <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-6 space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4 border-b border-slate-100 gap-4">
          <div className="flex items-center space-x-3">
            <div className={`p-2.5 rounded-md ${health ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : error ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-slate-100 text-slate-600'}`}>
              <Server className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">FastAPI Backend Connection Status</h2>
              <p className="text-xs text-slate-500">Live communication test between React (Port 5173) and FastAPI (Port 8000)</p>
            </div>
          </div>
          <button
            onClick={fetchHealth}
            disabled={loading}
            className="inline-flex items-center px-3.5 py-2 border border-slate-300 rounded-md text-xs font-semibold text-slate-800 bg-white hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-900 transition-colors disabled:opacity-50"
          >
            <Activity className={`w-3.5 h-3.5 mr-2 text-slate-700 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Pinging API...' : 'Re-test API Health'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-slate-50 rounded-md p-4 border border-slate-200 space-y-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">HTTP Endpoint Status</span>
            <div className="flex items-center space-x-2 pt-1">
              {health ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span className="text-base font-bold text-emerald-800 uppercase">{health.status}</span>
                </>
              ) : error ? (
                <>
                  <XCircle className="w-4 h-4 text-rose-600" />
                  <span className="text-base font-bold text-rose-800">Offline</span>
                </>
              ) : (
                <span className="text-base font-bold text-slate-500">Connecting...</span>
              )}
            </div>
            <p className="text-xs text-slate-500 font-mono">GET /api/health (200 OK)</p>
          </div>

          <div className="bg-slate-50 rounded-md p-4 border border-slate-200 space-y-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Application & Runtime</span>
            <div className="pt-1 text-slate-900 font-bold text-base">
              {health ? `${health.app_name} v${health.version}` : 'Not Connected'}
            </div>
            <p className="text-xs text-slate-500">
              Environment: <span className="font-medium text-slate-700">{health?.environment || 'unknown'}</span>
            </p>
          </div>

          <div className="bg-slate-50 rounded-md p-4 border border-slate-200 space-y-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Database Engine</span>
            <div className="flex items-center space-x-2 pt-1">
              <Database className="w-4 h-4 text-slate-700" />
              <span className="text-slate-900 font-bold text-sm">
                {health?.database || 'Pending Connection'}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Last probe timestamp: {lastChecked || 'Initial bootstrap'}
            </p>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-md bg-rose-50 border border-rose-200 text-rose-900 text-xs space-y-1">
            <div className="flex items-center gap-1.5 font-semibold text-rose-950">
              <ShieldAlert className="w-4 h-4 text-rose-700" />
              <span>Connection Notice</span>
            </div>
            <p className="text-rose-800">{error}</p>
            <p className="text-rose-700">Ensure the Uvicorn server is active on <code className="bg-rose-100 px-1 py-0.5 rounded font-mono">http://127.0.0.1:8000</code>.</p>
          </div>
        )}
      </div>

      {/* Architecture Modules Blueprint */}
      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Functional Engineering Modules</h2>
          <p className="text-xs text-slate-500">Production module boundaries established for development</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-md border border-slate-200 space-y-2.5">
            <div className="h-8 w-8 rounded-md bg-slate-100 text-slate-800 flex items-center justify-center font-bold">
              <Code2 className="w-4 h-4" />
            </div>
            <h3 className="font-semibold text-slate-900 text-sm">Authentication & RBAC</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              JWT token authorization with bcrypt password hashing. Role separation between students and placement officers.
            </p>
            <div className="pt-1 text-[11px] font-medium text-slate-800 flex items-center gap-1">
              <span>Day 2 Implementation</span> <ArrowRight className="w-3 h-3" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-md border border-slate-200 space-y-2.5">
            <div className="h-8 w-8 rounded-md bg-slate-100 text-slate-800 flex items-center justify-center font-bold">
              <FileText className="w-4 h-4" />
            </div>
            <h3 className="font-semibold text-slate-900 text-sm">PyMuPDF Resume Parser</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Automated PDF text layer extraction, skill dictionary matching, contact details, and student verification workflow.
            </p>
            <div className="pt-1 text-[11px] font-medium text-slate-800 flex items-center gap-1">
              <span>Day 3-4 Implementation</span> <ArrowRight className="w-3 h-3" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-md border border-slate-200 space-y-2.5">
            <div className="h-8 w-8 rounded-md bg-slate-100 text-slate-800 flex items-center justify-center font-bold">
              <Target className="w-4 h-4" />
            </div>
            <h3 className="font-semibold text-slate-900 text-sm">Job Matching & Skill Gaps</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Transparent, rule-based formula calculating exact skill overlap without black-box scores or hiring guarantees.
            </p>
            <div className="pt-1 text-[11px] font-medium text-slate-800 flex items-center gap-1">
              <span>Day 5-6 Implementation</span> <ArrowRight className="w-3 h-3" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-md border border-slate-200 space-y-2.5">
            <div className="h-8 w-8 rounded-md bg-slate-100 text-slate-800 flex items-center justify-center font-bold">
              <Layers className="w-4 h-4" />
            </div>
            <h3 className="font-semibold text-slate-900 text-sm">Application Tracker</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Rigid state-machine lifecycle (Applied to Selected), duplicate submission guards, and recruiter review tables.
            </p>
            <div className="pt-1 text-[11px] font-medium text-slate-800 flex items-center gap-1">
              <span>Day 7-8 Implementation</span> <ArrowRight className="w-3 h-3" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
