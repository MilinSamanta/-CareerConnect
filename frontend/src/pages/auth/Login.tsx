import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  Briefcase,
  Lock,
  Mail,
  AlertCircle,
  ArrowRight,
  ShieldCheck,
  UserCheck,
  Eye,
  EyeOff,
  CheckCircle2,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';

const devEnv = import.meta.env as ImportMetaEnv & {
  VITE_DEMO_STUDENT_EMAIL?: string;
  VITE_DEMO_STUDENT_PASSWORD?: string;
  VITE_DEMO_ADMIN_EMAIL?: string;
  VITE_DEMO_ADMIN_PASSWORD?: string;
};

export const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = (location.state as any)?.from?.pathname || null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Please enter both your institutional email and password.');
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      await login(email.trim(), password);
      const stored = localStorage.getItem('careerconnect_user');
      const role = stored ? JSON.parse(stored).role : 'student';

      if (from && from !== '/login' && from !== '/register') {
        navigate(from, { replace: true });
      } else if (role === 'admin') {
        navigate('/admin/dashboard', { replace: true });
      } else {
        navigate('/student/dashboard', { replace: true });
      }
    } catch (err: any) {
      const msg =
        err.response?.data?.detail || 'Authentication failed. Please check your credentials.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const showDevDemoQuickFill =
    import.meta.env.DEV &&
    Boolean(
      (devEnv.VITE_DEMO_STUDENT_EMAIL && devEnv.VITE_DEMO_STUDENT_PASSWORD) ||
        (devEnv.VITE_DEMO_ADMIN_EMAIL && devEnv.VITE_DEMO_ADMIN_PASSWORD)
    );

  const fillDemoAccount = (role: 'student' | 'admin') => {
    if (!import.meta.env.DEV) return;
    if (role === 'student' && devEnv.VITE_DEMO_STUDENT_EMAIL && devEnv.VITE_DEMO_STUDENT_PASSWORD) {
      setEmail(devEnv.VITE_DEMO_STUDENT_EMAIL);
      setPassword(devEnv.VITE_DEMO_STUDENT_PASSWORD);
    } else if (
      role === 'admin' &&
      devEnv.VITE_DEMO_ADMIN_EMAIL &&
      devEnv.VITE_DEMO_ADMIN_PASSWORD
    ) {
      setEmail(devEnv.VITE_DEMO_ADMIN_EMAIL);
      setPassword(devEnv.VITE_DEMO_ADMIN_PASSWORD);
    }
    setError(null);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Institutional Context Column */}
        <div className="lg:col-span-5 space-y-6 order-2 lg:order-1">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-600">
              <Briefcase className="w-3.5 h-3.5" />
              <span>CareerConnect Access</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-ink">
              One portal for campus drives and placement coordination
            </h1>
            <p className="text-sm text-ink-secondary leading-relaxed">
              Sign in with your institutional credentials to access your role-specific workspace.
            </p>
          </div>

          <ul className="space-y-3 text-xs text-ink-secondary border-t border-border pt-5">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-brand-600 flex-shrink-0 mt-0.5" />
              <span>
                <strong className="text-ink">Students:</strong> Parse PDF resumes, inspect
                deterministic job match ratios, and track every application stage.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-brand-600 flex-shrink-0 mt-0.5" />
              <span>
                <strong className="text-ink">Placement Officers:</strong> Publish hiring drives,
                screen candidate readiness, and update shortlist stages.
              </span>
            </li>
          </ul>
        </div>

        {/* Sign In Card */}
        <div className="lg:col-span-7 order-1 lg:order-2">
          <div className="bg-surface p-6 sm:p-8 rounded-lg border border-border shadow-sm space-y-6">
            <div className="space-y-1">
              <h2 className="text-xl font-bold tracking-tight text-ink">Sign in to your account</h2>
              <p className="text-xs text-ink-muted">
                Enter your registered university email and password
              </p>
            </div>

            {error && (
              <div className="p-3.5 rounded-md bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-900">
                <AlertCircle className="w-4 h-4 text-rose-700 flex-shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form className="space-y-4" onSubmit={handleSubmit} noValidate>
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-xs font-semibold text-ink mb-1.5"
                >
                  Institutional Email
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-ink-muted">
                    <Mail className="h-4 w-4" />
                  </div>
                  <input
                    id="login-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@college.edu"
                    className="w-full pl-9 pr-3 py-2.5 text-sm rounded-md border border-border-strong bg-surface text-ink placeholder:text-ink-muted/70 focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600 transition-colors"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-semibold text-ink mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-ink-muted">
                    <Lock className="h-4 w-4" />
                  </div>
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-9 pr-10 py-2.5 text-sm rounded-md border border-border-strong bg-surface text-ink placeholder:text-ink-muted/70 focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600 transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-ink-muted hover:text-ink"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                loading={submitting}
                iconRight={<ArrowRight className="w-4 h-4" />}
                className="w-full"
              >
                {submitting ? 'Signing in...' : 'Sign In'}
              </Button>
            </form>

            {/* Development-only Demo Quick-Fill Helper (stripped from production builds) */}
            {import.meta.env.DEV && showDevDemoQuickFill && (
              <div className="pt-5 border-t border-border space-y-2.5">
                <div className="flex items-center justify-between text-[11px] text-ink-muted">
                  <span className="font-semibold uppercase tracking-wider">
                    Local Dev Quick Fill
                  </span>
                  <span>Configured via .env.development.local</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {devEnv.VITE_DEMO_STUDENT_EMAIL && devEnv.VITE_DEMO_STUDENT_PASSWORD && (
                    <button
                      type="button"
                      onClick={() => fillDemoAccount('student')}
                      className="py-2 px-3 text-xs font-medium text-ink bg-canvas hover:bg-subtle rounded-md border border-border flex items-center justify-center gap-2 transition-colors"
                    >
                      <UserCheck className="w-3.5 h-3.5 text-brand-600" />
                      <span>Student Dev Account</span>
                    </button>
                  )}
                  {devEnv.VITE_DEMO_ADMIN_EMAIL && devEnv.VITE_DEMO_ADMIN_PASSWORD && (
                    <button
                      type="button"
                      onClick={() => fillDemoAccount('admin')}
                      className="py-2 px-3 text-xs font-medium text-ink bg-canvas hover:bg-subtle rounded-md border border-border flex items-center justify-center gap-2 transition-colors"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-brand-600" />
                      <span>Admin Dev Account</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="text-center text-xs text-ink-secondary pt-1">
              New graduating student?{' '}
              <Link to="/register" className="font-semibold text-brand-600 hover:underline">
                Create a student account
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
