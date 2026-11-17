import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-white border-t border-slate-200 mt-auto">
      <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-2">
          <p>© {new Date().getFullYear()} CareerConnect – AI-Powered Career & Placement Management Platform.</p>
          <p className="flex items-center gap-1.5 font-medium">
            <span>Final-Year CSE Major Project</span>
            <span>•</span>
            <span className="text-indigo-600 font-semibold">FastAPI + React + PostgreSQL</span>
          </p>
        </div>
      </div>
    </footer>
  );
};
