from pydantic import BaseModel
from typing import List, Optional


class MatchResult(BaseModel):
    job_id: int
    job_title: str
    company_name: str
    location: str
    job_type: str
    total_required_skills: int
    matching_skills: List[str]
    missing_skills: List[str]
    match_percentage: float
    coverage_ratio: str
    disclaimer: str = "This score indicates deterministic skill overlap with job requirements and does not guarantee an interview or hiring decision."


class SkillMarketDemand(BaseModel):
    skill_name: str
    frequency_count: int
    percentage_of_jobs: float


class LearningResource(BaseModel):
    title: str
    url: str
    source: str


class RecommendedSkillRoadmap(BaseModel):
    skill_name: str
    roadmap_key: str = ""
    category: str
    market_demand_rank: int
    documentation_url: Optional[str] = None
    learning_guide: str
    learning_steps: List[str] = []
    step_ids: List[str] = []
    practical_exercise: Optional[str] = None
    practical_exercises: List[str] = []
    additional_resources: List[LearningResource] = []
    is_curated: bool = True


class SkillGapAnalysisResponse(BaseModel):
    student_verified_skills: List[str]
    market_in_demand_skills: List[SkillMarketDemand]
    missing_critical_skills: List[str]
    recommended_roadmaps: List[RecommendedSkillRoadmap]
