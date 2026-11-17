from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional, List

class SkillBase(BaseModel):
    skill_name: str = Field(..., min_length=1, max_length=100)
    skill_type: str = "technical"  # 'technical', 'soft', 'tool'
    proficiency_level: str = "intermediate"

class SkillCreate(SkillBase):
    pass

class SkillResponse(SkillBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

class StudentProfileUpdate(BaseModel):
    phone_number: Optional[str] = None
    college_name: Optional[str] = None
    department: Optional[str] = None
    graduation_year: Optional[int] = None
    cgpa: Optional[float] = Field(None, ge=0.0, le=10.0)
    bio: Optional[str] = None

class StudentProfileResponse(BaseModel):
    id: int
    user_id: int
    full_name: str
    email: str
    phone_number: Optional[str] = None
    college_name: str
    department: str
    graduation_year: int
    cgpa: Optional[float] = None
    bio: Optional[str] = None
    skills: List[SkillResponse] = []
    has_resume: bool = False
    created_at: datetime

    class Config:
        from_attributes = True
