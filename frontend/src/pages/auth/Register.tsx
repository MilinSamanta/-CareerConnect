import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  Briefcase,
  Lock,
  Mail,
  User,
  School,
  Calendar,
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';

export const Register: React.FC = () => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [collegeName, setCollegeName] = useState('National Institute of Technology');
  const [department, setDepartment] = useState('Computer Science & Engineering');
  const [graduationYear, setGraduationYear] = useState<number>(2026);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !fullName.trim() ||
      !email.trim() ||
      !password ||
      !confirmPassword ||
      !collegeName.trim() ||
      !department.trim()
    ) {
      setError('Please complete all required registration fields.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Password and confirmation password do not match.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      await register({
        full_name: fullName.trim(),
        email: email.trim().toLowerCase(),
        password,
        confirm_password: confirmPassword,
        college_name: collegeName.trim(),
        department: department.trim(),
        graduation_year: graduationYear,
      });
      navigate('/student/dashboard', { replace: true });
    } catch (err: any) {
      const msg =
        err.response?.data?.detail || 'Registration failed. Please verify your details.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Left Context */}
        <div className="lg:col-span-5 space-y-5 lg:pt-6">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-600">
            <Briefcase className="w-3.5 h-3.5" />
            <span>Student Enrollment</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">
            Register your candidate profile for campus drives
          </h1>
          <p className="text-sm text-ink-secondary leading-relaxed">
            Your academic department and graduation cohort establish your baseline eligibility.
            Immediately after registration, you can upload your PDF resume to extract and verify
            skills.
          </p>

          <div className="p-4 rounded-lg bg-surface border border-border text-xs text-ink-secondary space-y-1.5">
            <div className="font-semibold text-ink">Academic Verification Policy</div>
            <p className="leading-relaxed">
              By registering, you confirm that your name, email, and academic details match
              official university records in accordance with our{' '}
              <Link to="/terms" className="text-brand-600 font-semibold hover:underline">
                Placement Terms
              </Link>
              .
            </p>
          </div>
        </div>

        {/* Right Form Card */}
        <div className="lg:col-span-7">
          <div className="bg-surface p-6 sm:p-8 rounded-lg border border-border shadow-sm space-y-6">
            <div className="space-y-1">
              <h2 className="text-xl font-bold tracking-tight text-ink">Create Student Account</h2>
              <p className="text-xs text-ink-muted">
                All fields are required to initialize your placement profile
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
                  htmlFor="reg-fullname"
                  className="block text-xs font-semibold text-ink mb-1.5"
                >
                  Full Legal Name
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-ink-muted">
                    <User className="h-4 w-4" />
                  </div>
                  <input
                    id="reg-fullname"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Ananya Verma"
                    className="w-full pl-9 pr-3 py-2.5 text-sm rounded-md border border-border-strong bg-surface text-ink placeholder:text-ink-muted/70 focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600 transition-colors"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="reg-email"
                  className="block text-xs font-semibold text-ink mb-1.5"
                >
                  Institutional Email
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-ink-muted">
                    <Mail className="h-4 w-4" />
                  </div>
                  <input
                    id="reg-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student.id@college.edu"
                    className="w-full pl-9 pr-3 py-2.5 text-sm rounded-md border border-border-strong bg-surface text-ink placeholder:text-ink-muted/70 focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600 transition-colors"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="reg-password"
                    className="block text-xs font-semibold text-ink mb-1.5"
                  >
                    Password (min 6 chars)
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-ink-muted">
                      <Lock className="h-4 w-4" />
                    </div>
                    <input
                      id="reg-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Create password"
                      className="w-full pl-9 pr-10 py-2.5 text-sm rounded-md border border-border-strong bg-surface text-ink placeholder:text-ink-muted/70 focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((p) => !p)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-ink-muted hover:text-ink"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reg-confirm-password"
                    className="block text-xs font-semibold text-ink mb-1.5"
                  >
                    Confirm Password
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-ink-muted">
                      <Lock className="h-4 w-4" />
                    </div>
                    <input
                      id="reg-confirm-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat password"
                      className="w-full pl-9 pr-3 py-2.5 text-sm rounded-md border border-border-strong bg-surface text-ink placeholder:text-ink-muted/70 focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600 transition-colors"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="reg-college"
                  className="block text-xs font-semibold text-ink mb-1.5"
                >
                  College / University Name
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-ink-muted">
                    <School className="h-4 w-4" />
                  </div>
                  <input
                    id="reg-college"
                    type="text"
                    required
                    value={collegeName}
                    onChange={(e) => setCollegeName(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 text-sm rounded-md border border-border-strong bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600 transition-colors"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="reg-dept"
                    className="block text-xs font-semibold text-ink mb-1.5"
                  >
                    Academic Department
                  </label>
                  <select
                    id="reg-dept"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm rounded-md border border-border-strong bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600 transition-colors"
                  >
                    <option value="Computer Science & Engineering">
                      Computer Science & Engineering
                    </option>
                    <option value="Information Technology">Information Technology</option>
                    <option value="Electronics & Communication">
                      Electronics & Communication
                    </option>
                    <option value="Electrical Engineering">Electrical Engineering</option>
                    <option value="Mechanical Engineering">Mechanical Engineering</option>
                    <option value="Civil Engineering">Civil Engineering</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="reg-gradyear"
                    className="block text-xs font-semibold text-ink mb-1.5"
                  >
                    Graduation Year
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-ink-muted">
                      <Calendar className="h-4 w-4" />
                    </div>
                    <input
                      id="reg-gradyear"
                      type="number"
                      required
                      min={2020}
                      max={2035}
                      value={graduationYear}
                      onChange={(e) => setGraduationYear(parseInt(e.target.value, 10) || 2026)}
                      className="w-full pl-9 pr-3 py-2.5 text-sm rounded-md border border-border-strong bg-surface text-ink font-mono focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600 transition-colors"
                    />
                  </div>
                </div>
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                loading={submitting}
                iconRight={<ArrowRight className="w-4 h-4" />}
                className="w-full mt-2"
              >
                {submitting ? 'Creating Student Profile...' : 'Complete Registration'}
              </Button>
            </form>

            <div className="text-center text-xs text-ink-secondary pt-2 border-t border-border">
              Already registered?{' '}
              <Link to="/login" className="font-semibold text-brand-600 hover:underline">
                Sign in to your account
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
