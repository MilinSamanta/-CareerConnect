from app.schemas.health import HealthResponse
from app.schemas.user import UserRegister, UserLogin, Token, UserResponse
from app.schemas.student import SkillCreate, SkillResponse, StudentProfileUpdate, StudentProfileResponse
from app.schemas.resume import ParsedResumeData, ResumeResponse, ApplySkillsRequest
from app.schemas.job import JobCreate, JobUpdate, JobResponse
from app.schemas.matching import MatchResult, SkillGapAnalysisResponse
from app.schemas.application import ApplicationCreate, ApplicationStatusUpdate, ApplicationResponse
from app.schemas.dashboard import StudentDashboardStats, AdminDashboardStats

__all__ = [
    "HealthResponse",
    "UserRegister",
    "UserLogin",
    "Token",
    "UserResponse",
    "SkillCreate",
    "SkillResponse",
    "StudentProfileUpdate",
    "StudentProfileResponse",
    "ParsedResumeData",
    "ResumeResponse",
    "ApplySkillsRequest",
    "JobCreate",
    "JobUpdate",
    "JobResponse",
    "MatchResult",
    "SkillGapAnalysisResponse",
    "ApplicationCreate",
    "ApplicationStatusUpdate",
    "ApplicationResponse",
    "StudentDashboardStats",
    "AdminDashboardStats",
]
