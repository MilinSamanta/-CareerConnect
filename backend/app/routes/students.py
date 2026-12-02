from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List
from app.database import get_db
from app.models.user import User
from app.models.student import StudentProfile, StudentSkill, Resume
from app.models.job import Job
from app.models.application import Application
from app.schemas.student import StudentProfileResponse, StudentProfileUpdate, SkillCreate, SkillResponse
from app.schemas.dashboard import StudentDashboardStats, ApplicationStatusCount
from app.schemas.job import JobResponse
from app.schemas.application import ApplicationResponse
from app.utils.security import require_student
from app.services.matching_service import calculate_job_match

router = APIRouter(prefix="/students", tags=["Students"])

@router.get("/profile", response_model=StudentProfileResponse)
def get_student_profile(current_user: User = Depends(require_student), db: Session = Depends(get_db)):
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Student profile not found")

    has_resume = db.query(Resume).filter(Resume.profile_id == profile.id).first() is not None

    return StudentProfileResponse(
        id=profile.id,
        user_id=current_user.id,
        full_name=current_user.full_name,
        email=current_user.email,
        phone_number=profile.phone_number,
        college_name=profile.college_name,
        department=profile.department,
        graduation_year=profile.graduation_year,
        cgpa=profile.cgpa,
        bio=profile.bio,
        skills=[SkillResponse.model_validate(s) for s in profile.skills],
        has_resume=has_resume,
        created_at=profile.created_at
    )

@router.put("/profile", response_model=StudentProfileResponse)
def update_student_profile(payload: StudentProfileUpdate, current_user: User = Depends(require_student), db: Session = Depends(get_db)):
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Student profile not found")

    if payload.phone_number is not None:
        profile.phone_number = payload.phone_number.strip()
    if payload.college_name is not None:
        profile.college_name = payload.college_name.strip()
    if payload.department is not None:
        profile.department = payload.department.strip()
    if payload.graduation_year is not None:
        profile.graduation_year = payload.graduation_year
    if payload.cgpa is not None:
        profile.cgpa = payload.cgpa
    if payload.bio is not None:
        profile.bio = payload.bio.strip()

    db.commit()
    db.refresh(profile)

    has_resume = db.query(Resume).filter(Resume.profile_id == profile.id).first() is not None

    return StudentProfileResponse(
        id=profile.id,
        user_id=current_user.id,
        full_name=current_user.full_name,
        email=current_user.email,
        phone_number=profile.phone_number,
        college_name=profile.college_name,
        department=profile.department,
        graduation_year=profile.graduation_year,
        cgpa=profile.cgpa,
        bio=profile.bio,
        skills=[SkillResponse.model_validate(s) for s in profile.skills],
        has_resume=has_resume,
        created_at=profile.created_at
    )

@router.post("/skills", response_model=SkillResponse, status_code=status.HTTP_201_CREATED)
def add_student_skill(payload: SkillCreate, current_user: User = Depends(require_student), db: Session = Depends(get_db)):
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Student profile not found")

    clean_name = payload.skill_name.strip()
    existing = db.query(StudentSkill).filter(
        StudentSkill.profile_id == profile.id,
        func.lower(StudentSkill.skill_name) == func.lower(clean_name)
    ).first()

    if existing:
        raise HTTPException(status_code=400, detail="This skill is already listed in your profile")

    new_skill = StudentSkill(
        profile_id=profile.id,
        skill_name=clean_name,
        skill_type=payload.skill_type,
        proficiency_level=payload.proficiency_level
    )
    db.add(new_skill)
    db.commit()
    db.refresh(new_skill)
    return new_skill

@router.delete("/skills/{skill_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_student_skill(skill_id: int, current_user: User = Depends(require_student), db: Session = Depends(get_db)):
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    skill = db.query(StudentSkill).filter(StudentSkill.id == skill_id, StudentSkill.profile_id == profile.id).first()
    if not skill:
        raise HTTPException(status_code=404, detail="Skill not found")

    db.delete(skill)
    db.commit()
    return None

@router.get("/dashboard", response_model=StudentDashboardStats)
def get_student_dashboard(current_user: User = Depends(require_student), db: Session = Depends(get_db)):
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Student profile not found")

    student_skills = [s.skill_name for s in profile.skills]
    has_resume = db.query(Resume).filter(Resume.profile_id == profile.id).first() is not None

    # Available active jobs
    active_jobs = db.query(Job).filter(Job.is_active == True).order_by(Job.created_at.desc()).all()
    total_available_jobs = len(active_jobs)

    # Calculate matches
    matching_jobs_count = 0
    recent_jobs_payload: List[JobResponse] = []
    
    # Pre-fetch student applications
    student_apps = db.query(Application).filter(Application.student_id == current_user.id).all()
    applied_job_ids = {a.job_id for a in student_apps}

    for idx, job in enumerate(active_jobs):
        match = calculate_job_match(student_skills, job)
        if match.match_percentage >= 50.0:
            matching_jobs_count += 1

        if idx < 8:
            req_skills = [s.skill_name for s in job.skills if s.is_required]
            pref_skills = [s.skill_name for s in job.skills if not s.is_required]

            recent_jobs_payload.append(JobResponse(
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
                match_percentage=match.match_percentage,
                has_applied=(job.id in applied_job_ids)
            ))

    # Application counts & distribution
    total_apps = len(student_apps)
    shortlisted = sum(1 for a in student_apps if a.status in ["Shortlisted", "Interview Scheduled"])
    selected = sum(1 for a in student_apps if a.status == "Selected")
    rejected = sum(1 for a in student_apps if a.status == "Rejected")

    status_counts: dict = {}
    for a in student_apps:
        status_counts[a.status] = status_counts.get(a.status, 0) + 1

    distribution = [ApplicationStatusCount(status=s, count=c) for s, c in status_counts.items()]

    recent_apps_payload = [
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
            student_department=profile.department,
            student_graduation_year=profile.graduation_year,
            student_cgpa=profile.cgpa,
            status=a.status,
            match_percentage=a.match_percentage,
            applied_at=a.applied_at,
            updated_at=a.updated_at
        )
        for a in sorted(student_apps, key=lambda x: x.applied_at, reverse=True)[:5]
    ]

    return StudentDashboardStats(
        total_available_jobs=total_available_jobs,
        matching_jobs_count=matching_jobs_count,
        total_applications=total_apps,
        shortlisted_count=shortlisted,
        selected_count=selected,
        rejected_count=rejected,
        has_resume=has_resume,
        verified_skills_count=len(student_skills),
        application_status_distribution=distribution,
        recent_jobs=recent_jobs_payload,
        recent_applications=recent_apps_payload
    )
