from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.schemas.learning_progress import (
    LearningProgressListResponse,
    LearningStepUpdateRequest,
    RoadmapProgressSummary,
)
from app.services.learning_progress_service import (
    get_all_progress_for_student,
    get_roadmap_progress_for_student,
    set_step_completion_for_student,
)
from app.utils.security import require_student

router = APIRouter(prefix="/learning-progress", tags=["Learning Progress"])


@router.get("", response_model=LearningProgressListResponse)
def get_my_learning_progress(
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    """Retrieve all roadmap progress for the authenticated student."""
    return get_all_progress_for_student(db=db, student_id=current_user.id)


@router.get("/roadmap", response_model=RoadmapProgressSummary)
def get_my_roadmap_progress(
    skill: str = Query(
        ...,
        min_length=1,
        max_length=80,
        description="Skill name or canonical roadmap key.",
    ),
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    """Retrieve progress for a single roadmap scoped to the authenticated student."""
    return get_roadmap_progress_for_student(
        db=db,
        student_id=current_user.id,
        skill_or_key=skill,
    )


@router.post("/steps/complete", response_model=RoadmapProgressSummary)
def mark_step_complete(
    payload: LearningStepUpdateRequest,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    """Mark a specific learning roadmap step as completed for the authenticated student."""
    return set_step_completion_for_student(
        db=db,
        student_id=current_user.id,
        skill_name=payload.skill_name,
        step_id=payload.step_id,
        completed=True,
    )


@router.post("/steps/incomplete", response_model=RoadmapProgressSummary)
def mark_step_incomplete(
    payload: LearningStepUpdateRequest,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    """Mark a specific learning roadmap step as incomplete for the authenticated student."""
    return set_step_completion_for_student(
        db=db,
        student_id=current_user.id,
        skill_name=payload.skill_name,
        step_id=payload.step_id,
        completed=False,
    )
