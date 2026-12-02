import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Briefcase, LogOut, Menu, X } from 'lucide-react';

interface NavItem {
  to: string;
  label: string;
}

const STUDENT_NAV: NavItem[] = [
  { to: '/student/dashboard', label: 'Overview' },
  { to: '/jobs', label: 'Open Drives' },
  { to: '/student/resumes', label: 'Resumes' },
  { to: '/student/skill-gaps', label: 'Skill Gaps' },
  { to: '/student/applications', label: 'Applications' },
  { to: '/student/profile', label: 'Profile' },
];

const ADMIN_NAV: NavItem[] = [
  { to: '/admin/dashboard', label: 'Console' },
  { to: '/admin/jobs', label: 'Hiring Drives' },
  { to: '/admin/applications', label: 'Applications' },
  { to: '/admin/students', label: 'Student Directory' },
];

const PUBLIC_NAV: NavItem[] = [
  { to: '/', label: 'Overview' },
  { to: '/jobs', label: 'Open Drives' },
];

export const Navbar: React.FC = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems =
    isAuthenticated && user?.role === 'student'
      ? STUDENT_NAV
      : isAuthenticated && user?.role === 'admin'
      ? ADMIN_NAV
      : PUBLIC_NAV;

  const handleLogout = () => {
    setMobileMenuOpen(false);
    logout();
    navigate('/login');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
      isActive
        ? 'bg-brand-50 text-brand-700 border border-brand-200/80'
        : 'text-ink-secondary hover:text-ink hover:bg-subtle border border-transparent'
    }`;

  const mobileLinkClass = ({ isActive }: { isActive: boolean }) =>
    `block px-3.5 py-2.5 rounded-md text-sm font-medium transition-colors ${
      isActive
        ? 'bg-brand-50 text-brand-700 border border-brand-200'
        : 'text-ink-secondary hover:text-ink hover:bg-subtle'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-surface/95 backdrop-blur-sm border-b border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16 gap-4">
          {/* Brand + Desktop Links */}
          <div className="flex items-center gap-6 min-w-0">
            <Link
              to={
                isAuthenticated && user?.role === 'admin'
                  ? '/admin/dashboard'
                  : isAuthenticated && user?.role === 'student'
                  ? '/student/dashboard'
                  : '/'
              }
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2.5 flex-shrink-0 group"
            >
              <div className="h-8 w-8 rounded-md bg-brand-600 flex items-center justify-center text-white transition-colors group-hover:bg-brand-700">
                <Briefcase className="h-4 w-4" />
              </div>
              <div className="flex flex-col leading-none">
                <span className="text-sm font-bold tracking-tight text-ink">
                  CareerConnect
                </span>
                <span className="text-[10px] font-medium text-ink-muted hidden sm:block mt-0.5">
                  Placement Portal
                </span>
              </div>
            </Link>

            <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
              {navItems.map((item) => (
                <NavLink key={item.to} to={item.to} end={item.to === '/'} className={navLinkClass}>
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          {/* Right User / Auth Controls */}
          <div className="flex items-center gap-2.5">
            {isAuthenticated && user ? (
              <div className="hidden md:flex items-center gap-3">
                <div className="flex items-center gap-2 pl-3 border-l border-border">
                  <div className="text-right leading-tight">
                    <div className="text-xs font-semibold text-ink">{user.fullName}</div>
                    <div className="text-[10px] font-medium uppercase tracking-wider text-ink-muted">
                      {user.role === 'admin' ? 'Placement Officer' : 'Student'}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-ink-secondary hover:text-rose-700 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors"
                  title="Sign out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            ) : (
              <div className="hidden md:flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-3.5 py-1.5 rounded-md text-xs font-semibold text-ink-secondary hover:text-ink hover:bg-subtle transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="px-3.5 py-1.5 rounded-md text-xs font-semibold text-white bg-brand-600 hover:bg-brand-700 transition-colors"
                >
                  Student Registration
                </Link>
              </div>
            )}

            {/* Mobile Menu Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="md:hidden p-2 rounded-md text-ink-secondary hover:text-ink hover:bg-subtle transition-colors"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-border bg-surface px-4 py-4 space-y-4">
          <nav className="space-y-1" aria-label="Mobile navigation">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMobileMenuOpen(false)}
                className={mobileLinkClass}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="pt-3 border-t border-border">
            {isAuthenticated && user ? (
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-ink">{user.fullName}</div>
                  <div className="text-xs text-ink-muted">
                    {user.email} • {user.role === 'admin' ? 'Placement Officer' : 'Student'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-2.5 px-3 rounded-md text-center text-sm font-semibold text-ink border border-border-strong bg-surface"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-2.5 px-3 rounded-md text-center text-sm font-semibold text-white bg-brand-600"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
