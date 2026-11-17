from pydantic import BaseModel
from datetime import datetime
from typing import Optional

class ApplicationCreate(BaseModel):
    job_id: int

class ApplicationStatusUpdate(BaseModel):
    status: str  # 'Applied', 'Under Review', 'Shortlisted', 'Interview Scheduled', 'Selected', 'Rejected'

class ApplicationResponse(BaseModel):
    id: int
    job_id: int
    job_title: str
    company_name: str
    location: str
    job_type: str
    student_id: int
    student_name: str
    student_email: str
    student_department: Optional[str] = None
    student_graduation_year: Optional[int] = None
    student_cgpa: Optional[float] = None
    status: str
    match_percentage: float
    applied_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
