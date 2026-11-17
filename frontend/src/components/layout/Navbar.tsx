import React from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, Shield, User } from 'lucide-react';

export const Navbar: React.FC = () => {
  return (
    <header className="sticky top-0 z-50 bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-3">
            <Link to="/" className="flex items-center space-x-2.5">
              <div className="h-9 w-9 rounded-md bg-slate-900 flex items-center justify-center text-white">
                <Briefcase className="h-4 w-4" />
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-lg font-bold tracking-tight text-slate-900">
                  CareerConnect
                </span>
                <span className="hidden sm:inline-block px-2 py-0.5 text-[11px] font-semibold tracking-wide bg-slate-100 text-slate-700 rounded-md border border-slate-200">
                  v0.1.0
                </span>
              </div>
            </Link>
          </div>

          <nav className="flex items-center space-x-4">
            <Link
              to="/"
              className="text-sm font-medium text-slate-700 hover:text-slate-900 px-2 py-1 rounded transition-colors"
            >
              System Overview
            </Link>
            <div className="h-4 w-px bg-slate-200" />
            <div className="flex items-center space-x-2">
              <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 text-slate-800 border border-slate-200">
                <User className="w-3.5 h-3.5 mr-1.5 text-slate-600" /> Student Portal
              </span>
              <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-slate-900 text-white">
                <Shield className="w-3.5 h-3.5 mr-1.5 text-slate-300" /> Admin Console
              </span>
            </div>
          </nav>
        </div>
      </div>
    </header>
  );
};
