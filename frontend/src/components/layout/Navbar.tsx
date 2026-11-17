import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Briefcase, LogOut } from 'lucide-react';

export const Navbar: React.FC = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <div className="flex items-center space-x-6">
            <Link to="/" className="flex items-center space-x-2.5">
              <div className="h-8 w-8 rounded-md bg-slate-900 flex items-center justify-center text-white">
                <Briefcase className="h-4 w-4" />
              </div>
              <span className="text-base font-bold tracking-tight text-slate-900">
                CareerConnect
              </span>
            </Link>

            {/* Navigation Links based on Auth State */}
            {isAuthenticated && user?.role === 'student' && (
              <nav className="hidden md:flex items-center space-x-1 text-xs font-semibold">
                <Link
                  to="/student/dashboard"
                  className="px-2.5 py-1.5 rounded-md text-slate-700 hover:text-slate-950 hover:bg-slate-50 transition-colors"
                >
                  Dashboard
                </Link>
                <Link
                  to="/jobs"
                  className="px-2.5 py-1.5 rounded-md text-slate-700 hover:text-slate-950 hover:bg-slate-50 transition-colors"
                >
                  Jobs
                </Link>
                <Link
                  to="/student/resumes"
                  className="px-2.5 py-1.5 rounded-md text-slate-700 hover:text-slate-950 hover:bg-slate-50 transition-colors"
                >
                  Resumes
                </Link>
                <Link
                  to="/student/skill-gaps"
                  className="px-2.5 py-1.5 rounded-md text-slate-700 hover:text-slate-950 hover:bg-slate-50 transition-colors"
                >
                  Skill Gaps
                </Link>
                <Link
                  to="/student/applications"
                  className="px-2.5 py-1.5 rounded-md text-slate-700 hover:text-slate-950 hover:bg-slate-50 transition-colors"
                >
                  Applications
                </Link>
                <Link
                  to="/student/profile"
                  className="px-2.5 py-1.5 rounded-md text-slate-700 hover:text-slate-950 hover:bg-slate-50 transition-colors"
                >
                  Profile
                </Link>
              </nav>
            )}

            {isAuthenticated && user?.role === 'admin' && (
              <nav className="hidden md:flex items-center space-x-1 text-xs font-semibold">
                <Link
                  to="/admin/dashboard"
                  className="px-2.5 py-1.5 rounded-md text-slate-700 hover:text-slate-950 hover:bg-slate-50 transition-colors"
                >
                  Admin Console
                </Link>
                <Link
                  to="/admin/jobs"
                  className="px-2.5 py-1.5 rounded-md text-slate-700 hover:text-slate-950 hover:bg-slate-50 transition-colors"
                >
                  Manage Jobs
                </Link>
                <Link
                  to="/admin/applications"
                  className="px-2.5 py-1.5 rounded-md text-slate-700 hover:text-slate-950 hover:bg-slate-50 transition-colors"
                >
                  Applications
                </Link>
                <Link
                  to="/admin/students"
                  className="px-2.5 py-1.5 rounded-md text-slate-700 hover:text-slate-950 hover:bg-slate-50 transition-colors"
                >
                  Student Directory
                </Link>
              </nav>
            )}

            {!isAuthenticated && (
              <nav className="hidden md:flex items-center space-x-2 text-xs font-semibold">
                <Link
                  to="/"
                  className="px-2.5 py-1.5 rounded-md text-slate-700 hover:text-slate-950 transition-colors"
                >
                  Overview
                </Link>
                <Link
                  to="/jobs"
                  className="px-2.5 py-1.5 rounded-md text-slate-700 hover:text-slate-950 transition-colors"
                >
                  Browse Drives
                </Link>
              </nav>
            )}
          </div>

          {/* Right User Actions */}
          <div className="flex items-center space-x-3 text-xs">
            {isAuthenticated && user ? (
              <div className="flex items-center space-x-3">
                <div className="flex items-center space-x-2">
                  <span className="font-semibold text-slate-900 hidden sm:inline-block">
                    {user.fullName}
                  </span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                    user.role === 'admin' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 border border-slate-200'
                  }`}>
                    {user.role}
                  </span>
                </div>
                <button
                  onClick={handleLogout}
                  className="p-1.5 text-slate-500 hover:text-rose-600 rounded-md hover:bg-slate-100 transition-colors"
                  title="Sign out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <Link
                  to="/login"
                  className="px-3 py-1.5 rounded-md font-semibold text-slate-700 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="px-3.5 py-1.5 rounded-md font-semibold text-white bg-slate-900 hover:bg-slate-800 transition-colors"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
