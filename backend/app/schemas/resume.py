from pydantic import BaseModel
from datetime import datetime
from typing import Optional, List, Dict, Any

class ParsedEducation(BaseModel):
    degree: Optional[str] = None
    institution: Optional[str] = None
    year: Optional[str] = None

class ParsedResumeData(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    education: List[str] = []
    technical_skills: List[str] = []
    soft_skills: List[str] = []
    projects: List[str] = []
    certifications: List[str] = []
    raw_word_count: int = 0
    is_scanned: bool = False
    notes: Optional[str] = None

class ResumeResponse(BaseModel):
    id: int
    profile_id: int
    filename: str
    file_size_bytes: int
    parsed_data: Optional[ParsedResumeData] = None
    uploaded_at: datetime

    class Config:
        from_attributes = True

class ApplySkillsRequest(BaseModel):
    skills: List[str]
    skill_type: str = "technical"
