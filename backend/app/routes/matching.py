from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from app.database import get_db
from app.models.user import User
from app.models.student import StudentProfile
from app.models.job import Job
from app.schemas.matching import MatchResult, RecommendedSkillRoadmap, SkillGapAnalysisResponse
from app.utils.security import require_student
from app.services.matching_service import (
    build_roadmaps_for_skills,
    calculate_job_match,
    perform_skill_gap_analysis,
)

router = APIRouter(prefix="/matching", tags=["Matching & Skill Gaps"])


@router.get("/recommendations", response_model=List[MatchResult])
def get_recommendations(
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db)
):
    """
    Returns compatibility scores for the current student across all active campus jobs,
    sorted from highest to lowest skill overlap.
    """
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Student profile not found")

    student_skills = [s.skill_name for s in profile.skills]
    active_jobs = db.query(Job).filter(Job.is_active == True).all()

    matches: List[MatchResult] = []
    for job in active_jobs:
        match = calculate_job_match(student_skills, job)
        matches.append(match)

    matches.sort(key=lambda m: m.match_percentage, reverse=True)
    return matches


@router.get("/{job_id}", response_model=MatchResult)
def get_job_match_details(
    job_id: int,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db)
):
    """
    Returns exact skill overlap breakdown (matching vs missing skills) for a specific job.
    """
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Student profile not found")

    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    student_skills = [s.skill_name for s in profile.skills]
    return calculate_job_match(student_skills, job)


@router.get("/skills/gap-analysis", response_model=SkillGapAnalysisResponse)
def get_gap_analysis(
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db)
):
    """
    Analyzes student skills against campus market demand and presents curated learning roadmaps.
    """
    return perform_skill_gap_analysis(student_id=current_user.id, db=db)


@router.get("/skills/roadmaps", response_model=List[RecommendedSkillRoadmap])
def get_skill_roadmaps(
    skills: Optional[str] = Query(
        None,
        description="Comma-separated list of target skills to build roadmaps for.",
    ),
    current_user: User = Depends(require_student),
):
    """
    Returns learning roadmaps for every valid skill supplied via query parameter
    without applying the global top-8 cap.
    """
    if not skills:
        return []
    raw_skills = [token for token in skills.split(",")]
    return build_roadmaps_for_skills(raw_skills)
