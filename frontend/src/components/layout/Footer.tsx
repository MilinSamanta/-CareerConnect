import React from 'react';
import { Link } from 'react-router-dom';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-white border-t border-slate-200 mt-auto">
      <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row items-center justify-between text-xs text-slate-600 gap-4">
          <p>© {new Date().getFullYear()} CareerConnect - Placement Management Platform.</p>
          
          <div className="flex items-center space-x-6">
            <Link to="/privacy" className="hover:text-slate-900 transition-colors">
              Privacy Policy
            </Link>
            <span className="text-slate-300">|</span>
            <Link to="/terms" className="hover:text-slate-900 transition-colors">
              Terms and Conditions
            </Link>
            <span className="text-slate-300">|</span>
            <span className="text-slate-500 font-mono">FastAPI + React + PostgreSQL</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
