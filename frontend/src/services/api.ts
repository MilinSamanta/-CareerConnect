import axios from 'axios';
import { 
  HealthCheckResponse, 
  AuthTokenResponse, 
  User, 
  StudentProfile, 
  Skill, 
  Resume, 
  Job, 
  JobCreatePayload,
  JobUpdatePayload,
  MatchResult, 
  RecommendedSkillRoadmap,
  SkillGapAnalysisResponse,
  RoadmapProgressSummary,
  LearningProgressListResponse,
  Application, 
  StudentDashboardStats, 
  AdminDashboardStats, 
  AdminStudentSummary,
  AdminStudentDetail
} from '../types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('careerconnect_token');
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// System & Health
export const checkHealth = async (): Promise<HealthCheckResponse> => {
  const res = await apiClient.get<HealthCheckResponse>('/health');
  return res.data;
};

// Authentication
export const loginApi = async (email: string, password: string): Promise<AuthTokenResponse> => {
  const res = await apiClient.post<AuthTokenResponse>('/auth/login', { email, password });
  return res.data;
};

export const registerApi = async (data: {
  full_name: string;
  email: string;
  password: string;
  confirm_password: string;
  college_name: string;
  department: string;
  graduation_year: number;
}): Promise<AuthTokenResponse> => {
  const res = await apiClient.post<AuthTokenResponse>('/auth/register', data);
  return res.data;
};

export const getMeApi = async (): Promise<User> => {
  const res = await apiClient.get<User>('/auth/me');
  return res.data;
};

// Student APIs
export const getStudentProfileApi = async (): Promise<StudentProfile> => {
  const res = await apiClient.get<StudentProfile>('/students/profile');
  return res.data;
};

export const updateStudentProfileApi = async (data: Partial<StudentProfile>): Promise<StudentProfile> => {
  const res = await apiClient.put<StudentProfile>('/students/profile', data);
  return res.data;
};

export const addStudentSkillApi = async (data: { skill_name: string; skill_type?: string; proficiency_level?: string }): Promise<Skill> => {
  const res = await apiClient.post<Skill>('/students/skills', data);
  return res.data;
};

export const removeStudentSkillApi = async (skillId: number): Promise<void> => {
  await apiClient.delete(`/students/skills/${skillId}`);
};

export const getStudentDashboardApi = async (): Promise<StudentDashboardStats> => {
  const res = await apiClient.get<StudentDashboardStats>('/students/dashboard');
  return res.data;
};

// Resume APIs
export const uploadResumeApi = async (file: File): Promise<Resume> => {
  const formData = new FormData();
  formData.append('file', file);
  const res = await apiClient.post<Resume>('/resumes/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
};

export const getResumesApi = async (): Promise<Resume[]> => {
  const res = await apiClient.get<Resume[]>('/resumes');
  return res.data;
};

export const applyExtractedSkillsApi = async (resumeId: number, skills: string[]): Promise<{ message: string }> => {
  const res = await apiClient.post<{ message: string }>(`/resumes/${resumeId}/apply-skills`, {
    skills,
    skill_type: 'technical',
  });
  return res.data;
};

export const deleteResumeApi = async (resumeId: number): Promise<void> => {
  await apiClient.delete(`/resumes/${resumeId}`);
};

// Job APIs
export const getJobsApi = async (params?: { q?: string; location?: string; job_type?: string; skill?: string; include_inactive?: boolean }): Promise<Job[]> => {
  const res = await apiClient.get<Job[]>('/jobs', { params });
  return res.data;
};

export const getJobByIdApi = async (jobId: number): Promise<Job> => {
  const res = await apiClient.get<Job>(`/jobs/${jobId}`);
  return res.data;
};

export const createJobApi = async (data: JobCreatePayload): Promise<Job> => {
  const res = await apiClient.post<Job>('/jobs', data);
  return res.data;
};

export const updateJobApi = async (jobId: number, data: JobUpdatePayload): Promise<Job> => {
  const res = await apiClient.put<Job>(`/jobs/${jobId}`, data);
  return res.data;
};

export const deleteJobApi = async (jobId: number): Promise<void> => {
  await apiClient.delete(`/jobs/${jobId}`);
};

// Matching & Gap Analysis
export const getRecommendationsApi = async (): Promise<MatchResult[]> => {
  const res = await apiClient.get<MatchResult[]>('/matching/recommendations');
  return res.data;
};

export const getJobMatchDetailsApi = async (jobId: number): Promise<MatchResult> => {
  const res = await apiClient.get<MatchResult>(`/matching/${jobId}`);
  return res.data;
};

export const getSkillGapAnalysisApi = async (): Promise<SkillGapAnalysisResponse> => {
  const res = await apiClient.get<SkillGapAnalysisResponse>('/matching/skills/gap-analysis');
  return res.data;
};

export const getSkillRoadmapsApi = async (skills: string[]): Promise<RecommendedSkillRoadmap[]> => {
  const res = await apiClient.get<RecommendedSkillRoadmap[]>('/matching/skills/roadmaps', {
    params: { skills: skills.join(',') },
  });
  return res.data;
};

// Learning Progress Tracking APIs
export const getAllLearningProgressApi = async (): Promise<LearningProgressListResponse> => {
  const res = await apiClient.get<LearningProgressListResponse>('/learning-progress');
  return res.data;
};

export const getRoadmapProgressApi = async (skill: string): Promise<RoadmapProgressSummary> => {
  const res = await apiClient.get<RoadmapProgressSummary>('/learning-progress/roadmap', {
    params: { skill },
  });
  return res.data;
};

export const completeLearningStepApi = async (
  skillName: string,
  stepId: string
): Promise<RoadmapProgressSummary> => {
  const res = await apiClient.post<RoadmapProgressSummary>('/learning-progress/steps/complete', {
    skill_name: skillName,
    step_id: stepId,
  });
  return res.data;
};

export const incompleteLearningStepApi = async (
  skillName: string,
  stepId: string
): Promise<RoadmapProgressSummary> => {
  const res = await apiClient.post<RoadmapProgressSummary>('/learning-progress/steps/incomplete', {
    skill_name: skillName,
    step_id: stepId,
  });
  return res.data;
};

// Application APIs
export const applyToJobApi = async (jobId: number): Promise<Application> => {
  const res = await apiClient.post<Application>('/applications', { job_id: jobId });
  return res.data;
};

export const getMyApplicationsApi = async (status?: string): Promise<Application[]> => {
  const res = await apiClient.get<Application[]>('/applications', { params: { status } });
  return res.data;
};

export const getAllApplicationsAdminApi = async (params?: { job_id?: number; status?: string }): Promise<Application[]> => {
  const res = await apiClient.get<Application[]>('/admin/applications', { params });
  return res.data;
};

export const updateApplicationStatusApi = async (applicationId: number, status: string): Promise<Application> => {
  const res = await apiClient.patch<Application>(`/admin/applications/${applicationId}/status`, { status });
  return res.data;
};

// Admin Dashboard APIs
export const getAdminDashboardApi = async (): Promise<AdminDashboardStats> => {
  const res = await apiClient.get<AdminDashboardStats>('/admin/dashboard');
  return res.data;
};

export const getAdminStudentsApi = async (): Promise<AdminStudentSummary[]> => {
  const res = await apiClient.get<AdminStudentSummary[]>('/admin/students');
  return res.data;
};

export const getAdminStudentDetailApi = async (studentId: number): Promise<AdminStudentDetail> => {
  const res = await apiClient.get<AdminStudentDetail>(`/admin/students/${studentId}`);
  return res.data;
};
