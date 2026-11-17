from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional, List

class JobSkillSchema(BaseModel):
    skill_name: str
    is_required: bool = True

class JobCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=200)
    company_name: str = Field(..., min_length=2, max_length=200)
    description: str = Field(..., min_length=10)
    location: str = Field(..., min_length=2, max_length=100)
    job_type: str = Field("Full-time", max_length=50)  # 'Full-time', 'Internship', 'Contract'
    salary_range: Optional[str] = None
    minimum_qualification: Optional[str] = "B.Tech / B.E."
    experience_required: Optional[str] = "Entry Level"
    deadline: Optional[datetime] = None
    required_skills: List[str] = []
    preferred_skills: List[str] = []

class JobUpdate(BaseModel):
    title: Optional[str] = None
    company_name: Optional[str] = None
    description: Optional[str] = None
    location: Optional[str] = None
    job_type: Optional[str] = None
    salary_range: Optional[str] = None
    minimum_qualification: Optional[str] = None
    experience_required: Optional[str] = None
    deadline: Optional[datetime] = None
    is_active: Optional[bool] = None
    required_skills: Optional[List[str]] = None
    preferred_skills: Optional[List[str]] = None

class JobResponse(BaseModel):
    id: int
    title: str
    company_name: str
    description: str
    location: str
    job_type: str
    salary_range: Optional[str] = None
    minimum_qualification: Optional[str] = None
    experience_required: Optional[str] = None
    deadline: Optional[datetime] = None
    is_active: bool
    required_skills: List[str] = []
    preferred_skills: List[str] = []
    created_at: datetime
    applications_count: int = 0
    match_percentage: Optional[float] = None
    has_applied: bool = False

    class Config:
        from_attributes = True
