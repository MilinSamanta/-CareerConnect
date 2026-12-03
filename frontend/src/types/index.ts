export type UserRole = 'student' | 'admin';

export interface User {
  id: number;
  email: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
}

export interface AuthTokenResponse {
  access_token: string;
  token_type: string;
  role: UserRole;
  user_id: number;
  full_name: string;
  email: string;
}

export interface Skill {
  id: number;
  skill_name: string;
  skill_type: string;
  proficiency_level: string;
  created_at: string;
}

export interface StudentProfile {
  id: number;
  user_id: number;
  full_name: string;
  email: string;
  phone_number?: string;
  college_name: string;
  department: string;
  graduation_year: number;
  cgpa?: number;
  bio?: string;
  skills: Skill[];
  has_resume: boolean;
  created_at: string;
}

export interface ParsedResumeData {
  name?: string;
  email?: string;
  phone?: string;
  education: string[];
  technical_skills: string[];
  soft_skills: string[];
  projects: string[];
  certifications: string[];
  raw_word_count: number;
  is_scanned: boolean;
  notes?: string;
}

export interface Resume {
  id: number;
  profile_id: number;
  filename: string;
  file_size_bytes: number;
  parsed_data?: ParsedResumeData;
  uploaded_at: string;
}

export interface Job {
  id: number;
  title: string;
  company_name: string;
  description: string;
  location: string;
  job_type: string;
  salary_range?: string;
  minimum_qualification?: string;
  experience_required?: string;
  deadline?: string;
  is_active: boolean;
  required_skills: string[];
  preferred_skills: string[];
  created_at: string;
  applications_count: number;
  match_percentage?: number;
  has_applied: boolean;
}

export interface JobCreatePayload {
  title: string;
  company_name: string;
  description: string;
  location: string;
  job_type: string;
  salary_range?: string;
  minimum_qualification?: string;
  experience_required?: string;
  deadline?: string;
  required_skills: string[];
  preferred_skills: string[];
}

export interface JobUpdatePayload extends Partial<JobCreatePayload> {
  is_active?: boolean;
}

export interface MatchResult {
  job_id: number;
  job_title: string;
  company_name: string;
  location: string;
  job_type: string;
  total_required_skills: number;
  matching_skills: string[];
  missing_skills: string[];
  match_percentage: number;
  coverage_ratio: string;
  disclaimer: string;
}

export interface SkillMarketDemand {
  skill_name: string;
  frequency_count: number;
  percentage_of_jobs: number;
}

export interface LearningResource {
  title: string;
  url: string;
  source: string;
}

export interface RecommendedSkillRoadmap {
  skill_name: string;
  roadmap_key?: string;
  category: string;
  market_demand_rank: number;
  documentation_url?: string | null;
  learning_guide: string;
  learning_steps: string[];
  step_ids?: string[];
  practical_exercise?: string | null;
  practical_exercises?: string[];
  additional_resources?: LearningResource[];
  is_curated: boolean;
}

export interface StepProgressItem {
  step_id: string;
  completed: boolean;
  completed_at?: string | null;
  updated_at?: string | null;
}

export interface RoadmapProgressSummary {
  roadmap_key: string;
  skill_name: string;
  total_steps: number;
  completed_steps: number;
  completed_step_ids: string[];
  progress_percentage: number;
  is_completed: boolean;
  next_incomplete_step_id?: string | null;
  step_statuses: StepProgressItem[];
  last_updated_at?: string | null;
}

export interface LearningProgressListResponse {
  items: RoadmapProgressSummary[];
  total_roadmaps_tracked: number;
  total_completed_roadmaps: number;
}

export interface SkillGapAnalysisResponse {
  student_verified_skills: string[];
  market_in_demand_skills: SkillMarketDemand[];
  missing_critical_skills: string[];
  recommended_roadmaps: RecommendedSkillRoadmap[];
}

export interface Application {
  id: number;
  job_id: number;
  job_title: string;
  company_name: string;
  location: string;
  job_type: string;
  student_id: number;
  student_name: string;
  student_email: string;
  student_department?: string;
  student_graduation_year?: number;
  student_cgpa?: number;
  status: string;
  match_percentage: number;
  applied_at: string;
  updated_at: string;
}

export interface ApplicationStatusCount {
  status: string;
  count: number;
}

export interface StudentDashboardStats {
  total_available_jobs: number;
  matching_jobs_count: number;
  total_applications: number;
  shortlisted_count: number;
  selected_count: number;
  rejected_count: number;
  has_resume: boolean;
  verified_skills_count: number;
  application_status_distribution: ApplicationStatusCount[];
  recent_jobs: Job[];
  recent_applications: Application[];
}

export interface DepartmentPlacementStat {
  department: string;
  total_students: number;
  placed_students: number;
  placement_rate: number;
}

export interface AdminDashboardStats {
  total_registered_students: number;
  total_jobs: number;
  total_applications: number;
  shortlisted_applications: number;
  selected_applications: number;
  rejected_applications: number;
  department_stats: DepartmentPlacementStat[];
  status_distribution: ApplicationStatusCount[];
  recent_applications: Application[];
}

export interface AdminStudentSummary {
  id: number;
  full_name: string;
  email: string;
  college_name: string;
  department: string;
  graduation_year?: number;
  cgpa?: number;
  has_resume: boolean;
  skills_count: number;
  applications_count: number;
  registered_at: string;
}

export interface AdminStudentDetail {
  id: number;
  full_name: string;
  email: string;
  phone_number?: string;
  college_name: string;
  department: string;
  graduation_year?: number;
  cgpa?: number;
  bio?: string;
  has_resume: boolean;
  resumes: Array<{
    id: number;
    filename: string;
    file_size_bytes: number;
    uploaded_at: string;
  }>;
  skills: Skill[];
  applications: Array<{
    id: number;
    job_id: number;
    job_title: string;
    company_name: string;
    location: string;
    job_type: string;
    status: string;
    match_percentage: number;
    applied_at: string;
  }>;
  registered_at: string;
}

export interface HealthCheckResponse {
  status: string;
  app_name: string;
  version: string;
  environment: string;
  database: string;
  timestamp: string;
}
