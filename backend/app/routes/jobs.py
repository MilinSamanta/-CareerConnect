from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import or_, func
from typing import List, Optional
from app.database import get_db
from app.models.user import User
from app.models.job import Job, JobSkill
from app.models.student import StudentProfile
from app.models.application import Application
from app.schemas.job import JobCreate, JobUpdate, JobResponse
from app.utils.security import get_current_user_optional, require_admin
from app.services.matching_service import calculate_job_match

router = APIRouter(prefix="/jobs", tags=["Jobs"])

@router.get("", response_model=List[JobResponse])
def get_jobs(
    q: Optional[str] = None,
    location: Optional[str] = None,
    job_type: Optional[str] = None,
    skill: Optional[str] = None,
    include_inactive: bool = False,
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    current_user: Optional[User] = Depends(get_current_user_optional),
    db: Session = Depends(get_db)
):
    query = db.query(Job)
    if not (include_inactive and current_user and current_user.role == "admin"):
        query = query.filter(Job.is_active == True)

    if q:
        search_pattern = f"%{q.strip()}%"
        query = query.filter(
            or_(
                Job.title.ilike(search_pattern),
                Job.company_name.ilike(search_pattern),
                Job.description.ilike(search_pattern)
            )
        )

    if location:
        query = query.filter(Job.location.ilike(f"%{location.strip()}%"))

    if job_type:
        query = query.filter(Job.job_type == job_type)

    if skill:
        query = query.join(Job.skills).filter(func.lower(JobSkill.skill_name) == func.lower(skill.strip()))

    jobs = query.order_by(Job.created_at.desc()).offset(skip).limit(limit).all()

    # Pre-fetch student info if logged in as student
    student_skills: List[str] = []
    applied_job_ids = set()
    if current_user and current_user.role == "student":
        profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
        if profile:
            student_skills = [s.skill_name for s in profile.skills]
        apps = db.query(Application.job_id).filter(Application.student_id == current_user.id).all()
        applied_job_ids = {a[0] for a in apps}

    results: List[JobResponse] = []
    for j in jobs:
        req_skills = [s.skill_name for s in j.skills if s.is_required]
        pref_skills = [s.skill_name for s in j.skills if not s.is_required]
        
        match_score = None
        if current_user and current_user.role == "student":
            match = calculate_job_match(student_skills, j)
            match_score = match.match_percentage

        results.append(JobResponse(
            id=j.id,
            title=j.title,
            company_name=j.company_name,
            description=j.description,
            location=j.location,
            job_type=j.job_type,
            salary_range=j.salary_range,
            minimum_qualification=j.minimum_qualification,
            experience_required=j.experience_required,
            deadline=j.deadline,
            is_active=j.is_active,
            required_skills=req_skills,
            preferred_skills=pref_skills,
            created_at=j.created_at,
            applications_count=len(j.applications),
            match_percentage=match_score,
            has_applied=(j.id in applied_job_ids)
        ))

    return results

@router.get("/{job_id}", response_model=JobResponse)
def get_job_by_id(
    job_id: int,
    current_user: Optional[User] = Depends(get_current_user_optional),
    db: Session = Depends(get_db)
):
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job listing not found")

    student_skills: List[str] = []
    has_applied = False
    if current_user and current_user.role == "student":
        profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
        if profile:
            student_skills = [s.skill_name for s in profile.skills]
        has_applied = db.query(Application).filter(Application.student_id == current_user.id, Application.job_id == job.id).first() is not None

    req_skills = [s.skill_name for s in job.skills if s.is_required]
    pref_skills = [s.skill_name for s in job.skills if not s.is_required]

    match_score = None
    if current_user and current_user.role == "student":
        match = calculate_job_match(student_skills, job)
        match_score = match.match_percentage

    return JobResponse(
        id=job.id,
        title=job.title,
        company_name=job.company_name,
        description=job.description,
        location=job.location,
        job_type=job.job_type,
        salary_range=job.salary_range,
        minimum_qualification=job.minimum_qualification,
        experience_required=job.experience_required,
        deadline=job.deadline,
        is_active=job.is_active,
        required_skills=req_skills,
        preferred_skills=pref_skills,
        created_at=job.created_at,
        applications_count=len(job.applications),
        match_percentage=match_score,
        has_applied=has_applied
    )

@router.post("", response_model=JobResponse, status_code=status.HTTP_201_CREATED)
def create_job(
    payload: JobCreate,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    new_job = Job(
        title=payload.title.strip(),
        company_name=payload.company_name.strip(),
        description=payload.description.strip(),
        location=payload.location.strip(),
        job_type=payload.job_type,
        salary_range=payload.salary_range.strip() if payload.salary_range else None,
        minimum_qualification=payload.minimum_qualification,
        experience_required=payload.experience_required,
        deadline=payload.deadline,
        is_active=True,
        created_by=current_user.id
    )
    db.add(new_job)
    db.flush()

    for s in payload.required_skills:
        clean = s.strip()
        if clean:
            db.add(JobSkill(job_id=new_job.id, skill_name=clean, is_required=True))

    for s in payload.preferred_skills:
        clean = s.strip()
        if clean and clean.lower() not in [req.lower() for req in payload.required_skills]:
            db.add(JobSkill(job_id=new_job.id, skill_name=clean, is_required=False))

    db.commit()
    db.refresh(new_job)

    req_skills = [s.skill_name for s in new_job.skills if s.is_required]
    pref_skills = [s.skill_name for s in new_job.skills if not s.is_required]

    return JobResponse(
        id=new_job.id,
        title=new_job.title,
        company_name=new_job.company_name,
        description=new_job.description,
        location=new_job.location,
        job_type=new_job.job_type,
        salary_range=new_job.salary_range,
        minimum_qualification=new_job.minimum_qualification,
        experience_required=new_job.experience_required,
        deadline=new_job.deadline,
        is_active=new_job.is_active,
        required_skills=req_skills,
        preferred_skills=pref_skills,
        created_at=new_job.created_at,
        applications_count=0,
        match_percentage=None,
        has_applied=False
    )

@router.put("/{job_id}", response_model=JobResponse)
def update_job(
    job_id: int,
    payload: JobUpdate,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job listing not found")

    if payload.title is not None:
        job.title = payload.title.strip()
    if payload.company_name is not None:
        job.company_name = payload.company_name.strip()
    if payload.description is not None:
        job.description = payload.description.strip()
    if payload.location is not None:
        job.location = payload.location.strip()
    if payload.job_type is not None:
        job.job_type = payload.job_type
    if payload.salary_range is not None:
        job.salary_range = payload.salary_range.strip()
    if payload.minimum_qualification is not None:
        job.minimum_qualification = payload.minimum_qualification
    if payload.experience_required is not None:
        job.experience_required = payload.experience_required
    if payload.deadline is not None:
        job.deadline = payload.deadline
    if payload.is_active is not None:
        job.is_active = payload.is_active

    # Update skills if provided
    if payload.required_skills is not None or payload.preferred_skills is not None:
        db.query(JobSkill).filter(JobSkill.job_id == job.id).delete()
        reqs = payload.required_skills if payload.required_skills is not None else []
        prefs = payload.preferred_skills if payload.preferred_skills is not None else []
        
        for s in reqs:
            if s.strip():
                db.add(JobSkill(job_id=job.id, skill_name=s.strip(), is_required=True))
        for s in prefs:
            if s.strip():
                db.add(JobSkill(job_id=job.id, skill_name=s.strip(), is_required=False))

    db.commit()
    db.refresh(job)

    req_skills = [s.skill_name for s in job.skills if s.is_required]
    pref_skills = [s.skill_name for s in job.skills if not s.is_required]

    return JobResponse(
        id=job.id,
        title=job.title,
        company_name=job.company_name,
        description=job.description,
        location=job.location,
        job_type=job.job_type,
        salary_range=job.salary_range,
        minimum_qualification=job.minimum_qualification,
        experience_required=job.experience_required,
        deadline=job.deadline,
        is_active=job.is_active,
        required_skills=req_skills,
        preferred_skills=pref_skills,
        created_at=job.created_at,
        applications_count=len(job.applications),
        match_percentage=None,
        has_applied=False
    )

@router.delete("/{job_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_job(
    job_id: int,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job listing not found")

    db.delete(job)
    db.commit()
    return None
