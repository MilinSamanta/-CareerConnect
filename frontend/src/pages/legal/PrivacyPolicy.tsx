import React from 'react';
import { Shield, Lock, Eye } from 'lucide-react';
import { Link } from 'react-router-dom';

export const PrivacyPolicy: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      {/* Breadcrumb */}
      <nav className="text-xs text-slate-500 space-x-2">
        <Link to="/" className="hover:text-slate-800 transition-colors">Home</Link>
        <span>/</span>
        <span className="text-slate-900 font-medium">Privacy Policy</span>
      </nav>

      {/* Header */}
      <div className="border-b border-slate-200 pb-6 space-y-2">
        <div className="inline-flex items-center space-x-2 px-2.5 py-1 rounded bg-slate-100 text-slate-800 text-xs font-medium">
          <Shield className="w-3.5 h-3.5 text-slate-600" />
          <span>Institutional Data Governance</span>
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          Privacy Policy
        </h1>
        <p className="text-sm text-slate-600">
          Effective Date: November 17, 2026. Applicable to all registered students, institutional faculty, and authorized campus recruiters on the CareerConnect platform.
        </p>
      </div>

      {/* Content Sections */}
      <div className="space-y-8 text-sm text-slate-700 leading-relaxed">
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
            <span className="text-slate-400 font-mono text-sm">1.</span> Institutional Scope and Purpose
          </h2>
          <p>
            CareerConnect is deployed strictly for academic institutions to administer on-campus placement drives, internship notifications, and student career readiness diagnostics. We operate as an institutional data processor on behalf of the college placement cell. We do not sell student data, track personal browsing behavior across third-party websites, or display commercial third-party advertisements.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
            <span className="text-slate-400 font-mono text-sm">2.</span> Information Collected
          </h2>
          <p>
            We collect only the factual educational and contact information required to facilitate recruitment:
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
            <li><strong>Account Credentials:</strong> Full name, institutional email address, and cryptographically salted password hashes. Passwords are never stored in plain text.</li>
            <li><strong>Academic Profile Data:</strong> College name, department, program of study, graduation year, and cumulative grade point average (CGPA).</li>
            <li><strong>Application History:</strong> Job listings applied to, interview schedules, match overlap percentages, and application status timestamps.</li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
            <span className="text-slate-400 font-mono text-sm">3.</span> Resume Uploads and Automated Extraction
          </h2>
          <p>
            When a student uploads a resume in PDF format:
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
            <li>The PDF file is stored on secure, authenticated server storage with randomized filenames to prevent direct URL enumeration.</li>
            <li>The text layer is parsed using the deterministic PyMuPDF library to extract technical skills, soft skills, educational history, and project summaries.</li>
            <li>Extracted records are presented directly to the student for manual review, correction, and verification before being committed to their candidate profile.</li>
            <li>Scanned PDFs lacking digital text layers are not processed through third-party public AI APIs; OCR processing is restricted to authorized on-premise modules.</li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
            <span className="text-slate-400 font-mono text-sm">4.</span> Access Control and Information Sharing
          </h2>
          <p>
            Information stored in CareerConnect is partitioned using strict Role-Based Access Control (RBAC):
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-2">
            <div className="p-4 rounded-md border border-slate-200 bg-white space-y-1.5">
              <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                <Eye className="w-4 h-4 text-slate-500" /> Authorized Placement Officers
              </div>
              <p className="text-xs text-slate-600">
                Institutional coordinators have administrative access to monitor aggregate placement statistics, verify student eligibility, and transmit shortlisted rosters to hiring partners.
              </p>
            </div>
            <div className="p-4 rounded-md border border-slate-200 bg-white space-y-1.5">
              <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-slate-500" /> Registered Hiring Partners
              </div>
              <p className="text-xs text-slate-600">
                Recruiters can inspect student profiles and resumes only after the student has formally submitted an application to that specific job opportunity.
              </p>
            </div>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
            <span className="text-slate-400 font-mono text-sm">5.</span> Data Retention and Deletion
          </h2>
          <p>
            Student profile records and resumes are retained for the duration of the student's active enrollment and placement cycle. Students may request complete deletion of their uploaded resume files and account profiles at any time through their dashboard or by contacting the campus placement administrator.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
            <span className="text-slate-400 font-mono text-sm">6.</span> Security Standards
          </h2>
          <p>
            CareerConnect implements enterprise security safeguards including:
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
            <li>All data in transit is protected using TLS/HTTPS encryption with HTTP Strict Transport Security (HSTS).</li>
            <li>Authentication is enforced via JSON Web Tokens (JWT) with restricted expiration intervals.</li>
            <li>Database interactions execute through SQLAlchemy parameterized queries, protecting against SQL injection vulnerabilities.</li>
            <li>File uploads undergo strict MIME-type validation and size limits (5 MB maximum).</li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
            <span className="text-slate-400 font-mono text-sm">7.</span> Contact Information
          </h2>
          <p>
            For privacy inquiries, data access requests, or verification of placement cell records, please contact:
          </p>
          <div className="p-4 rounded-md border border-slate-200 bg-slate-50 text-xs space-y-1 font-mono text-slate-700">
            <div>Office of Career Services and Placement</div>
            <div>Department of Computer Science and Engineering</div>
            <div>Email: placement-cell@institutional-domain.edu</div>
          </div>
        </section>
      </div>
    </div>
  );
};
