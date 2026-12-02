from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Dict, Any
from app.database import get_db
from app.models.user import User
from app.models.student import StudentProfile, Resume
from app.models.job import Job
from app.models.application import Application
from app.schemas.dashboard import AdminDashboardStats, DepartmentPlacementStat, ApplicationStatusCount
from app.schemas.application import ApplicationResponse
from app.utils.security import require_admin

router = APIRouter(prefix="/admin", tags=["Administrator Dashboard"])

@router.get("/dashboard", response_model=AdminDashboardStats)
def get_admin_dashboard(
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    total_students = db.query(User).filter(User.role == "student").count()
    total_jobs = db.query(Job).filter(Job.is_active == True).count()
    
    all_apps = db.query(Application).all()
    total_applications = len(all_apps)
    shortlisted = sum(1 for a in all_apps if a.status in ["Shortlisted", "Interview Scheduled"])
    selected = sum(1 for a in all_apps if a.status == "Selected")
    rejected = sum(1 for a in all_apps if a.status == "Rejected")

    # Status distribution for Recharts
    status_counts: Dict[str, int] = {}
    for a in all_apps:
        status_counts[a.status] = status_counts.get(a.status, 0) + 1
    status_distribution = [
        ApplicationStatusCount(status=s, count=c) for s, c in status_counts.items()
    ]

    # Department placement metrics
    dept_stats: List[DepartmentPlacementStat] = []
    departments = (
        db.query(StudentProfile.department, func.count(StudentProfile.id))
        .group_by(StudentProfile.department)
        .all()
    )

    for dept_name, count in departments:
        # Count how many students in this department have a 'Selected' status
        placed_count = (
            db.query(Application)
            .join(StudentProfile, StudentProfile.user_id == Application.student_id)
            .filter(StudentProfile.department == dept_name, Application.status == "Selected")
            .distinct(Application.student_id)
            .count()
        )
        rate = round((placed_count / count) * 100.0, 1) if count > 0 else 0.0
        dept_stats.append(DepartmentPlacementStat(
            department=dept_name,
            total_students=count,
            placed_students=placed_count,
            placement_rate=rate
        ))

    # Recent applications (latest 6)
    recent_apps: List[ApplicationResponse] = []
    recent_query = db.query(Application).order_by(Application.applied_at.desc()).limit(6).all()
    for a in recent_query:
        profile = db.query(StudentProfile).filter(StudentProfile.user_id == a.student_id).first()
        recent_apps.append(ApplicationResponse(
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

    return AdminDashboardStats(
        total_registered_students=total_students,
        total_jobs=total_jobs,
        total_applications=total_applications,
        shortlisted_applications=shortlisted,
        selected_applications=selected,
        rejected_applications=rejected,
        department_stats=dept_stats,
        status_distribution=status_distribution,
        recent_applications=recent_apps
    )

@router.get("/students")
def get_admin_students(
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    students = db.query(User).filter(User.role == "student").order_by(User.created_at.desc()).all()

    roster = []
    for s in students:
        profile = s.student_profile
        has_resume = False
        skills_count = 0
        if profile:
            has_resume = db.query(Resume).filter(Resume.profile_id == profile.id).first() is not None
            skills_count = len(profile.skills)
        app_count = db.query(Application).filter(Application.student_id == s.id).count()

        roster.append({
            "id": s.id,
            "full_name": s.full_name,
            "email": s.email,
            "college_name": profile.college_name if profile else "N/A",
            "department": profile.department if profile else "N/A",
            "graduation_year": profile.graduation_year if profile else None,
            "cgpa": profile.cgpa if profile else None,
            "has_resume": has_resume,
            "skills_count": skills_count,
            "applications_count": app_count,
            "registered_at": s.created_at
        })
    return roster


@router.get("/students/{student_id}")
def get_admin_student_detail(
    student_id: int,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    student = db.query(User).filter(User.id == student_id, User.role == "student").first()
    if not student:
        raise HTTPException(status_code=404, detail="Student record not found")

    profile = student.student_profile
    resumes = []
    skills = []
    if profile:
        resumes = [
            {
                "id": r.id,
                "filename": r.filename,
                "file_size_bytes": r.file_size_bytes,
                "uploaded_at": r.uploaded_at,
            }
            for r in db.query(Resume).filter(Resume.profile_id == profile.id).order_by(Resume.uploaded_at.desc()).all()
        ]
        skills = [
            {
                "id": sk.id,
                "skill_name": sk.skill_name,
                "skill_type": sk.skill_type,
                "proficiency_level": sk.proficiency_level,
                "created_at": sk.created_at,
            }
            for sk in profile.skills
        ]

    apps = db.query(Application).filter(Application.student_id == student.id).order_by(Application.applied_at.desc()).all()
    app_list = [
        {
            "id": a.id,
            "job_id": a.job_id,
            "job_title": a.job.title,
            "company_name": a.job.company_name,
            "location": a.job.location,
            "job_type": a.job.job_type,
            "status": a.status,
            "match_percentage": a.match_percentage,
            "applied_at": a.applied_at,
        }
        for a in apps
    ]

    return {
        "id": student.id,
        "full_name": student.full_name,
        "email": student.email,
        "phone_number": profile.phone_number if profile else None,
        "college_name": profile.college_name if profile else "N/A",
        "department": profile.department if profile else "N/A",
        "graduation_year": profile.graduation_year if profile else None,
        "cgpa": profile.cgpa if profile else None,
        "bio": profile.bio if profile else None,
        "has_resume": len(resumes) > 0,
        "resumes": resumes,
        "skills": skills,
        "applications": app_list,
        "registered_at": student.created_at,
    }
