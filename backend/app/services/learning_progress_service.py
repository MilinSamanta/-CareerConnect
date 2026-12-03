from datetime import datetime, timezone
from typing import Dict, List, Optional
from fastapi import HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.learning_progress import LearningStepProgress
from app.schemas.learning_progress import (
    LearningProgressListResponse,
    RoadmapProgressSummary,
    StepProgressItem,
)
from app.schemas.matching import RecommendedSkillRoadmap
from app.services.matching_service import (
    MAX_SKILL_NAME_LENGTH,
    build_roadmap_for_skill,
    resolve_display_name_for_key,
)


def resolve_valid_roadmap(skill_or_key: str) -> RecommendedSkillRoadmap:
    """Resolve and validate a skill or canonical roadmap key into its roadmap definition."""
    clean = skill_or_key.strip()
    if not clean or len(clean) > MAX_SKILL_NAME_LENGTH:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid skill or roadmap identifier (must be 1-{MAX_SKILL_NAME_LENGTH} characters).",
        )
    return build_roadmap_for_skill(clean, rank=1)


def _validate_step_id(roadmap: RecommendedSkillRoadmap, step_id: str) -> str:
    clean_step_id = step_id.strip()
    if clean_step_id not in roadmap.step_ids:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"Invalid step identifier '{clean_step_id}' for roadmap '{roadmap.skill_name}'. "
                f"Valid steps: {', '.join(roadmap.step_ids)}."
            ),
        )
    return clean_step_id


def _build_progress_summary(
    roadmap: RecommendedSkillRoadmap,
    rows: List[LearningStepProgress],
) -> RoadmapProgressSummary:
    rows_by_step: Dict[str, LearningStepProgress] = {row.step_id: row for row in rows}
    step_statuses: List[StepProgressItem] = []
    completed_step_ids: List[str] = []
    last_updated_at: Optional[datetime] = None

    for sid in roadmap.step_ids:
        row = rows_by_step.get(sid)
        is_done = bool(row and row.is_completed)
        if is_done:
            completed_step_ids.append(sid)
        step_statuses.append(
            StepProgressItem(
                step_id=sid,
                completed=is_done,
                completed_at=row.completed_at if (row and is_done) else None,
                updated_at=row.updated_at if row else None,
            )
        )
        if row and row.updated_at:
            if last_updated_at is None or row.updated_at > last_updated_at:
                last_updated_at = row.updated_at

    total_steps = len(roadmap.step_ids)
    completed_count = len(completed_step_ids)
    progress_percentage = (
        round((completed_count / total_steps) * 100.0, 1) if total_steps > 0 else 0.0
    )
    completed_set = set(completed_step_ids)
    next_incomplete_step_id = next(
        (sid for sid in roadmap.step_ids if sid not in completed_set),
        None,
    )

    return RoadmapProgressSummary(
        roadmap_key=roadmap.roadmap_key,
        skill_name=roadmap.skill_name,
        total_steps=total_steps,
        completed_steps=completed_count,
        completed_step_ids=completed_step_ids,
        progress_percentage=progress_percentage,
        is_completed=total_steps > 0 and completed_count == total_steps,
        next_incomplete_step_id=next_incomplete_step_id,
        step_statuses=step_statuses,
        last_updated_at=last_updated_at,
    )


def get_roadmap_progress_for_student(
    db: Session,
    student_id: int,
    skill_or_key: str,
) -> RoadmapProgressSummary:
    """Return persistent learning progress for the authenticated student on a given skill roadmap."""
    roadmap = resolve_valid_roadmap(skill_or_key)
    rows = (
        db.query(LearningStepProgress)
        .filter(
            LearningStepProgress.student_id == student_id,
            LearningStepProgress.roadmap_key == roadmap.roadmap_key,
        )
        .all()
    )
    return _build_progress_summary(roadmap, rows)


def set_step_completion_for_student(
    db: Session,
    student_id: int,
    skill_name: str,
    step_id: str,
    completed: bool,
) -> RoadmapProgressSummary:
    """
    Idempotently mark a step complete or incomplete for the authenticated student,
    preventing duplicate rows via database unique constraint and safe upsert handling.
    """
    roadmap = resolve_valid_roadmap(skill_name)
    valid_step_id = _validate_step_id(roadmap, step_id)
    now = datetime.now(timezone.utc)

    existing = (
        db.query(LearningStepProgress)
        .filter(
            LearningStepProgress.student_id == student_id,
            LearningStepProgress.roadmap_key == roadmap.roadmap_key,
            LearningStepProgress.step_id == valid_step_id,
        )
        .first()
    )

    if existing:
        existing.is_completed = completed
        if completed:
            existing.completed_at = existing.completed_at or now
        else:
            existing.completed_at = None
        existing.updated_at = now
        db.commit()
    elif completed:
        record = LearningStepProgress(
            student_id=student_id,
            roadmap_key=roadmap.roadmap_key,
            step_id=valid_step_id,
            is_completed=True,
            completed_at=now,
            created_at=now,
            updated_at=now,
        )
        db.add(record)
        try:
            db.commit()
        except IntegrityError:
            db.rollback()
            concurrent_row = (
                db.query(LearningStepProgress)
                .filter(
                    LearningStepProgress.student_id == student_id,
                    LearningStepProgress.roadmap_key == roadmap.roadmap_key,
                    LearningStepProgress.step_id == valid_step_id,
                )
                .first()
            )
            if concurrent_row:
                concurrent_row.is_completed = True
                concurrent_row.completed_at = concurrent_row.completed_at or now
                concurrent_row.updated_at = now
                db.commit()

    return get_roadmap_progress_for_student(db, student_id, roadmap.skill_name)


def get_all_progress_for_student(
    db: Session,
    student_id: int,
) -> LearningProgressListResponse:
    """Retrieve all persisted roadmap progress records scoped exclusively to the current student."""
    rows = (
        db.query(LearningStepProgress)
        .filter(LearningStepProgress.student_id == student_id)
        .order_by(LearningStepProgress.updated_at.desc())
        .all()
    )

    grouped: Dict[str, List[LearningStepProgress]] = {}
    for row in rows:
        grouped.setdefault(row.roadmap_key, []).append(row)

    items: List[RoadmapProgressSummary] = []
    for roadmap_key, key_rows in grouped.items():
        display_skill = resolve_display_name_for_key(roadmap_key)
        roadmap = build_roadmap_for_skill(display_skill, rank=1)
        items.append(_build_progress_summary(roadmap, key_rows))

    total_completed_roadmaps = sum(1 for item in items if item.is_completed)
    return LearningProgressListResponse(
        items=items,
        total_roadmaps_tracked=len(items),
        total_completed_roadmaps=total_completed_roadmaps,
    )
