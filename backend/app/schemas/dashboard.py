from pydantic import BaseModel
from typing import List, Dict, Any, Optional
from app.schemas.application import ApplicationResponse
from app.schemas.job import JobResponse

class ApplicationStatusCount(BaseModel):
    status: str
    count: int

class StudentDashboardStats(BaseModel):
    total_available_jobs: int
    matching_jobs_count: int
    total_applications: int
    shortlisted_count: int
    selected_count: int
    rejected_count: int
    has_resume: bool
    verified_skills_count: int
    application_status_distribution: List[ApplicationStatusCount]
    recent_jobs: List[JobResponse]
    recent_applications: List[ApplicationResponse]

class DepartmentPlacementStat(BaseModel):
    department: str
    total_students: int
    placed_students: int
    placement_rate: float

class AdminDashboardStats(BaseModel):
    total_registered_students: int
    total_jobs: int
    total_applications: int
    shortlisted_applications: int
    selected_applications: int
    rejected_applications: int
    department_stats: List[DepartmentPlacementStat]
    status_distribution: List[ApplicationStatusCount]
    recent_applications: List[ApplicationResponse]
