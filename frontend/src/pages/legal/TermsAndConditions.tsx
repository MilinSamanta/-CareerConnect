import React from 'react';
import { AlertTriangle, Scale } from 'lucide-react';
import { Link } from 'react-router-dom';

export const TermsAndConditions: React.FC = () => {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <nav className="text-xs text-ink-muted flex items-center gap-2">
        <Link to="/" className="hover:text-ink transition-colors">
          Home
        </Link>
        <span>/</span>
        <span className="text-ink font-medium">Terms and Conditions</span>
      </nav>

      <div className="border-b border-border pb-6 space-y-2.5">
        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded bg-subtle border border-border text-ink-secondary text-xs font-semibold">
          <Scale className="w-3.5 h-3.5 text-brand-600" />
          <span>Institutional Placement Regulations</span>
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-ink">Terms and Conditions</h1>
        <p className="text-sm text-ink-secondary">
          Effective Date: November 17, 2026. Governing use of the CareerConnect campus placement
          portal.
        </p>
      </div>

      <div className="space-y-8 text-sm text-ink-secondary leading-relaxed">
        <section className="space-y-2.5">
          <h2 className="text-base font-semibold text-ink flex items-center gap-2">
            <span className="text-ink-muted font-mono text-xs">01</span>
            <span>Acceptance and Institutional Mandate</span>
          </h2>
          <p>
            By accessing or registering on CareerConnect, students and authorized coordinators agree
            to comply with these Terms and Conditions as well as the official Placement Guidelines
            established by the institution&apos;s Career and Placement Cell.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-base font-semibold text-ink flex items-center gap-2">
            <span className="text-ink-muted font-mono text-xs">02</span>
            <span>Accuracy of Academic and Professional Information</span>
          </h2>
          <p>
            Students bear full responsibility for the accuracy of information provided in their
            candidate profiles and uploaded resumes:
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong className="text-ink">CGPA Verification:</strong> Academic records are subject
              to verification against university registrar records.
            </li>
            <li>
              <strong className="text-ink">Skill Assertions:</strong> Technical skills and
              certifications added to your profile must reflect actual competence.
            </li>
            <li>
              <strong className="text-ink">Resume Fidelity:</strong> Extracted resume details must
              be verified by the student prior to importing skills or applying to drives.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-semibold text-ink flex items-center gap-2">
            <span className="text-ink-muted font-mono text-xs">03</span>
            <span>Disclaimer Regarding Compatibility Scores</span>
          </h2>
          <div className="p-4 rounded-lg border border-amber-200 bg-amber-50/70 text-amber-950 space-y-2">
            <div className="flex items-center gap-2 font-semibold text-xs text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-700 flex-shrink-0" />
              <span>Deterministic Skill Match Notice</span>
            </div>
            <p className="text-xs text-amber-900 leading-relaxed">
              Job Compatibility Scores provided by CareerConnect measure deterministic skill overlap
              between the candidate&apos;s verified skill inventory and explicit requirements listed
              on a job posting. A high compatibility score does not guarantee shortlisting,
              interview invitations, or employment offers.
            </p>
          </div>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-base font-semibold text-ink flex items-center gap-2">
            <span className="text-ink-muted font-mono text-xs">04</span>
            <span>Placement Drive Protocol</span>
          </h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong className="text-ink">Application Commitment:</strong> Submitting an
              application indicates commitment to participate in scheduled assessments and interview
              rounds if shortlisted.
            </li>
            <li>
              <strong className="text-ink">Offer Policies:</strong> Students receiving verified
              offers are governed by institutional placement board policies.
            </li>
          </ul>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-base font-semibold text-ink flex items-center gap-2">
            <span className="text-ink-muted font-mono text-xs">05</span>
            <span>System Security and Prohibited Conduct</span>
          </h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>Sharing session credentials or tokens with unauthorized individuals.</li>
            <li>Automated bulk uploads or unauthorized scraping of candidate or drive records.</li>
            <li>Submitting malformed or malicious PDF payloads or probing access boundaries.</li>
          </ul>
        </section>
      </div>
    </div>
  );
};
