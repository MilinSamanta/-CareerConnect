from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime, timezone
from app.database import get_db
from app.models.user import User
from app.models.student import StudentProfile
from app.models.job import Job
from app.models.application import Application
from app.schemas.application import ApplicationCreate, ApplicationStatusUpdate, ApplicationResponse
from app.utils.security import require_student, require_admin
from app.services.matching_service import calculate_job_match

router = APIRouter(tags=["Applications"])

VALID_APPLICATION_STATUSES = [
    "Applied",
    "Under Review",
    "Shortlisted",
    "Interview Scheduled",
    "Selected",
    "Rejected"
]

@router.post("/applications", response_model=ApplicationResponse, status_code=status.HTTP_201_CREATED)
def apply_to_job(
    payload: ApplicationCreate,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db)
):
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Student profile not found")

    job = db.query(Job).filter(Job.id == payload.job_id).first()
    if not job or not job.is_active:
        raise HTTPException(status_code=404, detail="Active job listing not found")

    # Check for duplicate submission
    existing = db.query(Application).filter(
        Application.student_id == current_user.id,
        Application.job_id == payload.job_id
    ).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You have already submitted an application for this job posting."
        )

    # Compute deterministic match percentage
    student_skills = [s.skill_name for s in profile.skills]
    match = calculate_job_match(student_skills, job)

    new_app = Application(
        student_id=current_user.id,
        job_id=job.id,
        status="Applied",
        match_percentage=match.match_percentage
    )
    db.add(new_app)
    db.commit()
    db.refresh(new_app)

    return ApplicationResponse(
        id=new_app.id,
        job_id=job.id,
        job_title=job.title,
        company_name=job.company_name,
        location=job.location,
        job_type=job.job_type,
        student_id=current_user.id,
        student_name=current_user.full_name,
        student_email=current_user.email,
        student_department=profile.department,
        student_graduation_year=profile.graduation_year,
        student_cgpa=profile.cgpa,
        status=new_app.status,
        match_percentage=new_app.match_percentage,
        applied_at=new_app.applied_at,
        updated_at=new_app.updated_at
    )

@router.get("/applications", response_model=List[ApplicationResponse])
def get_my_applications(
    status_filter: Optional[str] = Query(None, alias="status"),
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db)
):
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    query = db.query(Application).filter(Application.student_id == current_user.id)
    
    if status_filter:
        query = query.filter(Application.status == status_filter.strip())

    apps = query.order_by(Application.applied_at.desc()).all()

    return [
        ApplicationResponse(
            id=a.id,
            job_id=a.job_id,
            job_title=a.job.title,
            company_name=a.job.company_name,
            location=a.job.location,
            job_type=a.job.job_type,
            student_id=current_user.id,
            student_name=current_user.full_name,
            student_email=current_user.email,
            student_department=profile.department if profile else None,
            student_graduation_year=profile.graduation_year if profile else None,
            student_cgpa=profile.cgpa if profile else None,
            status=a.status,
            match_percentage=a.match_percentage,
            applied_at=a.applied_at,
            updated_at=a.updated_at
        )
        for a in apps
    ]

@router.get("/admin/applications", response_model=List[ApplicationResponse])
def get_all_applications_admin(
    job_id: Optional[int] = None,
    status_filter: Optional[str] = Query(None, alias="status"),
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    query = db.query(Application)

    if job_id:
        query = query.filter(Application.job_id == job_id)
    if status_filter:
        query = query.filter(Application.status == status_filter.strip())

    apps = query.order_by(Application.applied_at.desc()).all()

    results: List[ApplicationResponse] = []
    for a in apps:
        profile = db.query(StudentProfile).filter(StudentProfile.user_id == a.student_id).first()
        results.append(ApplicationResponse(
            id=a.id,
            job_id=a.job_id,
            job_title=a.job.title,
            company_name=a.job.company_name,
            location=a.job.location,
            job_type=a.job.job_type,
            student_id=a.student.id,
            student_name=a.student.full_name,
            student_email=a.student.email,
            student_department=profile.department if profile else None,
            student_graduation_year=profile.graduation_year if profile else None,
            student_cgpa=profile.cgpa if profile else None,
            status=a.status,
            match_percentage=a.match_percentage,
            applied_at=a.applied_at,
            updated_at=a.updated_at
        ))
    return results

@router.patch("/admin/applications/{application_id}/status", response_model=ApplicationResponse)
def update_application_status(
    application_id: int,
    payload: ApplicationStatusUpdate,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    if payload.status not in VALID_APPLICATION_STATUSES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid status value. Must be one of: {', '.join(VALID_APPLICATION_STATUSES)}"
        )

    app = db.query(Application).filter(Application.id == application_id).first()
    if not app:
        raise HTTPException(status_code=404, detail="Application record not found")

    app.status = payload.status
    app.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(app)

    profile = db.query(StudentProfile).filter(StudentProfile.user_id == app.student_id).first()

    return ApplicationResponse(
        id=app.id,
        job_id=app.job_id,
        job_title=app.job.title,
        company_name=app.job.company_name,
        location=app.job.location,
        job_type=app.job.job_type,
        student_id=app.student.id,
        student_name=app.student.full_name,
        student_email=app.student.email,
        student_department=profile.department if profile else None,
        student_graduation_year=profile.graduation_year if profile else None,
        student_cgpa=profile.cgpa if profile else None,
        status=app.status,
        match_percentage=app.match_percentage,
        applied_at=app.applied_at,
        updated_at=app.updated_at
    )
