import React from 'react';
import { Shield, Lock, Eye } from 'lucide-react';
import { Link } from 'react-router-dom';

export const PrivacyPolicy: React.FC = () => {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <nav className="text-xs text-ink-muted flex items-center gap-2">
        <Link to="/" className="hover:text-ink transition-colors">
          Home
        </Link>
        <span>/</span>
        <span className="text-ink font-medium">Privacy Policy</span>
      </nav>

      <div className="border-b border-border pb-6 space-y-2.5">
        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded bg-subtle border border-border text-ink-secondary text-xs font-semibold">
          <Shield className="w-3.5 h-3.5 text-brand-600" />
          <span>Institutional Data Governance</span>
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-ink">Privacy Policy</h1>
        <p className="text-sm text-ink-secondary">
          Effective Date: November 17, 2026. Applicable to all registered students, institutional
          faculty, and authorized campus recruiters on CareerConnect.
        </p>
      </div>

      <div className="space-y-8 text-sm text-ink-secondary leading-relaxed">
        <section className="space-y-2.5">
          <h2 className="text-base font-semibold text-ink flex items-center gap-2">
            <span className="text-ink-muted font-mono text-xs">01</span>
            <span>Institutional Scope and Purpose</span>
          </h2>
          <p>
            CareerConnect is deployed strictly for academic institutions to administer on-campus
            placement drives, internship notifications, and student career readiness diagnostics.
            We operate as an institutional data processor on behalf of the college placement cell.
            We do not sell student data, track personal browsing behavior across third-party
            websites, or display commercial advertisements.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-base font-semibold text-ink flex items-center gap-2">
            <span className="text-ink-muted font-mono text-xs">02</span>
            <span>Information Collected</span>
          </h2>
          <p>
            We collect only the factual educational and contact information required to facilitate
            recruitment:
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong className="text-ink">Account Credentials:</strong> Full name, institutional
              email address, and cryptographically salted password hashes. Passwords are never
              stored in plain text.
            </li>
            <li>
              <strong className="text-ink">Academic Profile Data:</strong> College name, department,
              program of study, graduation year, and cumulative grade point average (CGPA).
            </li>
            <li>
              <strong className="text-ink">Application History:</strong> Job listings applied to,
              interview schedules, match overlap percentages, and application status timestamps.
            </li>
          </ul>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-base font-semibold text-ink flex items-center gap-2">
            <span className="text-ink-muted font-mono text-xs">03</span>
            <span>Resume Uploads and Automated Extraction</span>
          </h2>
          <p>When a student uploads a resume in PDF format:</p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              The PDF file is stored on authenticated server storage with randomized filenames to
              prevent direct URL enumeration.
            </li>
            <li>
              The text layer is parsed using the deterministic PyMuPDF library to extract
              technical skills, soft skills, educational history, and project summaries.
            </li>
            <li>
              Extracted records are presented directly to the student for manual review and
              confirmation before being committed to their candidate profile.
            </li>
            <li>
              Scanned PDFs lacking digital text layers are not forwarded to external third-party
              AI APIs.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-semibold text-ink flex items-center gap-2">
            <span className="text-ink-muted font-mono text-xs">04</span>
            <span>Access Control and Information Sharing</span>
          </h2>
          <p>
            Information stored in CareerConnect is partitioned using strict Role-Based Access
            Control (RBAC):
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div className="p-4 rounded-lg border border-border bg-surface space-y-1.5">
              <div className="font-semibold text-ink flex items-center gap-1.5 text-xs">
                <Eye className="w-4 h-4 text-brand-600" /> Authorized Placement Officers
              </div>
              <p className="text-xs text-ink-secondary leading-relaxed">
                Institutional coordinators hold administrative access to monitor placement
                statistics, verify student eligibility, and share shortlisted rosters with hiring
                partners.
              </p>
            </div>
            <div className="p-4 rounded-lg border border-border bg-surface space-y-1.5">
              <div className="font-semibold text-ink flex items-center gap-1.5 text-xs">
                <Lock className="w-4 h-4 text-brand-600" /> Registered Hiring Partners
              </div>
              <p className="text-xs text-ink-secondary leading-relaxed">
                Recruiters inspect candidate profiles and resumes only after a student formally
                submits an application to that specific placement drive.
              </p>
            </div>
          </div>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-base font-semibold text-ink flex items-center gap-2">
            <span className="text-ink-muted font-mono text-xs">05</span>
            <span>Data Retention and Deletion</span>
          </h2>
          <p>
            Student profile records and resumes are retained for the duration of the student&apos;s
            active enrollment and placement cycle. Students may delete uploaded resume files from
            their Resume Manager at any time or request full account deletion through the campus
            placement administrator.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-base font-semibold text-ink flex items-center gap-2">
            <span className="text-ink-muted font-mono text-xs">06</span>
            <span>Security Standards</span>
          </h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>Data in transit is encrypted via TLS/HTTPS in production deployments.</li>
            <li>Authentication is enforced via JSON Web Tokens (JWT) with bounded lifetimes.</li>
            <li>Database interactions execute through SQLAlchemy parameterized queries.</li>
            <li>Resume uploads enforce PDF validation and a 5 MB maximum size limit.</li>
          </ul>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-base font-semibold text-ink flex items-center gap-2">
            <span className="text-ink-muted font-mono text-xs">07</span>
            <span>Institutional Contact</span>
          </h2>
          <div className="p-4 rounded-lg border border-border bg-surface text-xs space-y-1 font-mono text-ink-secondary">
            <div className="font-semibold text-ink">Office of Career Services and Placement</div>
            <div>Department of Computer Science and Engineering</div>
            <div>Contact via your campus placement coordinator</div>
          </div>
        </section>
      </div>
    </div>
  );
};
