import React from 'react';
import { AlertTriangle, Scale } from 'lucide-react';
import { Link } from 'react-router-dom';

export const TermsAndConditions: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      {/* Breadcrumb */}
      <nav className="text-xs text-slate-500 space-x-2">
        <Link to="/" className="hover:text-slate-800 transition-colors">Home</Link>
        <span>/</span>
        <span className="text-slate-900 font-medium">Terms and Conditions</span>
      </nav>

      {/* Header */}
      <div className="border-b border-slate-200 pb-6 space-y-2">
        <div className="inline-flex items-center space-x-2 px-2.5 py-1 rounded bg-slate-100 text-slate-800 text-xs font-medium">
          <Scale className="w-3.5 h-3.5 text-slate-600" />
          <span>Institutional Placement Regulations</span>
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          Terms and Conditions
        </h1>
        <p className="text-sm text-slate-600">
          Effective Date: November 17, 2026. Governing the use of the CareerConnect campus placement portal.
        </p>
      </div>

      {/* Content Sections */}
      <div className="space-y-8 text-sm text-slate-700 leading-relaxed">
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
            <span className="text-slate-400 font-mono text-sm">1.</span> Acceptance and Institutional Mandate
          </h2>
          <p>
            By accessing or registering on the CareerConnect platform, students and authorized recruiters agree to comply with these Terms and Conditions as well as the official Placement Guidelines established by the institution's Career and Placement Cell. Failure to adhere to these terms may result in de-registration from campus recruitment drives.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
            <span className="text-slate-400 font-mono text-sm">2.</span> Accuracy of Academic and Professional Information
          </h2>
          <p>
            Students bear full legal and ethical responsibility for the veracity of the information provided in their candidate profiles and uploaded resumes:
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
            <li><strong>CGPA and Backlog Verification:</strong> Academic records are subject to direct verification against university registrar databases. Falsification of CGPA, graduation year, or academic history results in immediate disqualification.</li>
            <li><strong>Skill Assertions:</strong> Technical skills, project deliverables, and certifications uploaded to the system must reflect actual competence and verified contributions.</li>
            <li><strong>Resume Fidelity:</strong> Extracted resume details must be manually verified by the student prior to submitting applications. The institution accepts no liability for uncorrected parsing discrepancies.</li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
            <span className="text-slate-400 font-mono text-sm">3.</span> Disclaimer Regarding Compatibility Scores
          </h2>
          <div className="p-4 rounded-md border border-amber-200 bg-amber-50/60 text-amber-950 space-y-2">
            <div className="flex items-center gap-2 font-semibold text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-700 flex-shrink-0" />
              <span>Deterministic Skill Match Notice</span>
            </div>
            <p className="text-xs text-amber-900 leading-relaxed">
              Job Compatibility Scores provided by CareerConnect measure deterministic skill overlap between the candidate's verified skill inventory and the explicit requirements stated in a job posting. A high compatibility score does not guarantee shortlisting, interview invitations, or employment offers. Final hiring decisions rest exclusively with the participating recruiting organizations.
            </p>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
            <span className="text-slate-400 font-mono text-sm">4.</span> Placement Drive Protocol and Commitment
          </h2>
          <p>
            When applying for institutional placement opportunities:
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
            <li><strong>Application Binding:</strong> Submitting an application constitutes a formal commitment to participate in the entire recruitment process (online assessments, technical rounds, and interviews) if shortlisted.</li>
            <li><strong>Offer Acceptance Rules:</strong> In accordance with the college placement charter, students receiving a verified offer meeting the institutional threshold are bound by one-offer / dream-company policies as defined by the Placement Board.</li>
            <li><strong>Interview Attendance:</strong> Unexcused absence from scheduled interview rounds results in an automatic hold on subsequent job applications.</li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
            <span className="text-slate-400 font-mono text-sm">5.</span> System Security and Prohibited Conduct
          </h2>
          <p>
            Users are strictly prohibited from:
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
            <li>Sharing account credentials, session tokens, or API keys with unauthorized individuals.</li>
            <li>Automating bulk resume uploads or scraping candidate information via unauthorized scripts.</li>
            <li>Attempting to bypass role-based access boundaries or submitting malicious payloads in PDF files.</li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
            <span className="text-slate-400 font-mono text-sm">6.</span> Intellectual Property and Platform Operation
          </h2>
          <p>
            The software, database schemas, and documentation comprising CareerConnect are the intellectual property of the project team and academic department. The system is provided for authorized educational use without warranties of uninterrupted uptime during campus network maintenance windows.
          </p>
        </section>
      </div>
    </div>
  );
};
