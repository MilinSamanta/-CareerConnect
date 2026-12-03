from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, ConfigDict, Field, field_validator


class LearningStepUpdateRequest(BaseModel):
    skill_name: str = Field(..., min_length=1, max_length=80)
    step_id: str = Field(..., min_length=1, max_length=50)

    @field_validator("skill_name", "step_id")
    @classmethod
    def strip_non_empty(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Value cannot be blank.")
        return cleaned


class StepProgressItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    step_id: str
    completed: bool
    completed_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class RoadmapProgressSummary(BaseModel):
    roadmap_key: str
    skill_name: str
    total_steps: int
    completed_steps: int
    completed_step_ids: List[str]
    progress_percentage: float
    is_completed: bool
    next_incomplete_step_id: Optional[str] = None
    step_statuses: List[StepProgressItem] = []
    last_updated_at: Optional[datetime] = None


class LearningProgressListResponse(BaseModel):
    items: List[RoadmapProgressSummary]
    total_roadmaps_tracked: int
    total_completed_roadmaps: int
