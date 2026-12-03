import os
import secrets
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from datetime import datetime, timedelta, timezone
from app.config import settings
from app.database import SessionLocal, init_database
import app.models  # noqa: F401
from app.models.user import User
from app.models.student import StudentProfile, StudentSkill
from app.models.job import Job, JobSkill
from app.utils.security import get_password_hash


def seed_database():
    if not settings.is_development:
        raise RuntimeError(
            "seed_data.py is restricted to local development and cannot run in "
            f"'{settings.ENVIRONMENT}' mode. Use scripts/create_admin.py to provision "
            "an administrator in production."
        )

    print("Initializing local development database...")
    init_database()
    db = SessionLocal()

    try:
        # 1. Optional Local Dev Admin (only when DEV_SEED_ADMIN_PASSWORD is explicitly supplied)
        admin_email = os.getenv("DEV_SEED_ADMIN_EMAIL", "admin@careerconnect.edu").strip().lower()
        admin_password = os.getenv("DEV_SEED_ADMIN_PASSWORD", "")
        existing_admin = db.query(User).filter(User.email == admin_email).first()
        if existing_admin:
            print("Local administrator account already exists.")
        elif admin_password:
            admin_user = User(
                email=admin_email,
                hashed_password=get_password_hash(admin_password),
                full_name="College Placement Cell Admin",
                role="admin",
                is_active=True,
            )
            db.add(admin_user)
            db.commit()
            print(f"Local administrator account created: {admin_email}")
        else:
            print(
                "Skipping admin creation (set DEV_SEED_ADMIN_PASSWORD or run "
                "scripts/create_admin.py)."
            )

        # 2. Local Development Sample Student Account (no hardcoded credentials)
        demo_student_email = (
            os.getenv("DEV_SEED_STUDENT_EMAIL", "rahul.sharma@college.edu").strip().lower()
        )
        existing_student = db.query(User).filter(User.email == demo_student_email).first()
        if not existing_student:
            student_password = os.getenv("DEV_SEED_STUDENT_PASSWORD") or secrets.token_urlsafe(18)
            student_user = User(
                email=demo_student_email,
                hashed_password=get_password_hash(student_password),
                full_name="Rahul Sharma",
                role="student",
                is_active=True,
            )
            db.add(student_user)
            db.flush()

            student_profile = StudentProfile(
                user_id=student_user.id,
                phone_number="+91 9876543210",
                college_name="National Institute of Technology",
                department="Computer Science & Engineering",
                graduation_year=2026,
                cgpa=8.75,
                bio=(
                    "Final-year CSE student interested in Full-Stack Web Development, "
                    "Distributed Systems, and Python."
                ),
            )
            db.add(student_profile)
            db.flush()

            initial_skills = [
                ("Python", "technical"),
                ("JavaScript", "technical"),
                ("React", "technical"),
                ("SQL", "technical"),
                ("FastAPI", "technical"),
                ("Git", "technical"),
                ("Communication", "soft"),
                ("Problem Solving", "soft"),
            ]
            for s_name, s_type in initial_skills:
                db.add(
                    StudentSkill(
                        profile_id=student_profile.id,
                        skill_name=s_name,
                        skill_type=s_type,
                        proficiency_level="intermediate",
                    )
                )

            db.commit()
            print(f"Sample development student profile created: {demo_student_email}")

        # 3. Seed Realistic Campus Job Listings
        existing_jobs = db.query(Job).count()
        if existing_jobs == 0:
            print("Seeding initial campus recruitment job drives...")

            jobs_data = [
                {
                    "title": "Graduate Software Engineer (Backend)",
                    "company_name": "Nexus Cloud Technologies",
                    "description": (
                        "We are seeking a proactive Graduate Software Engineer to develop "
                        "high-throughput REST APIs and scalable backend services. You will "
                        "collaborate with engineering teams on database optimization, "
                        "microservice architecture, and automated test suites."
                    ),
                    "location": "Bengaluru (Hybrid)",
                    "job_type": "Full-time",
                    "salary_range": "10 - 14 LPA",
                    "minimum_qualification": "B.Tech CSE / IT with >= 7.5 CGPA",
                    "experience_required": "Fresher (2025/2026 Batch)",
                    "deadline": datetime.now(timezone.utc) + timedelta(days=25),
                    "required_skills": ["Python", "FastAPI", "SQL", "Git"],
                    "preferred_skills": ["Docker", "PostgreSQL", "Redis"],
                },
                {
                    "title": "Frontend Developer Intern",
                    "company_name": "Apex Digital Labs",
                    "description": (
                        "Apex Digital Labs is hiring a 6-month Frontend Intern to build clean, "
                        "responsive client dashboards and user interfaces using React, "
                        "TypeScript, and modern CSS frameworks."
                    ),
                    "location": "Hyderabad (On-site)",
                    "job_type": "Internship",
                    "salary_range": "35,000 / month stipend",
                    "minimum_qualification": "B.Tech / B.E. in CSE, IT, or ECE",
                    "experience_required": "Fresher",
                    "deadline": datetime.now(timezone.utc) + timedelta(days=15),
                    "required_skills": ["React", "JavaScript", "HTML", "CSS"],
                    "preferred_skills": ["TypeScript", "Tailwind CSS", "Vite"],
                },
                {
                    "title": "Data Analyst Trainee",
                    "company_name": "FinMetrics Analytics",
                    "description": (
                        "Join our quantitative analytics division as a Data Analyst Trainee. "
                        "Responsible for querying relational datasets, cleaning transaction "
                        "records, generating visualization dashboards, and presenting insights "
                        "to executive leadership."
                    ),
                    "location": "Pune (On-site)",
                    "job_type": "Full-time",
                    "salary_range": "8 - 11 LPA",
                    "minimum_qualification": "B.Tech / MCA with strong SQL proficiency",
                    "experience_required": "Fresher",
                    "deadline": datetime.now(timezone.utc) + timedelta(days=30),
                    "required_skills": ["SQL", "Python", "Excel"],
                    "preferred_skills": ["Power BI", "Pandas", "Tableau"],
                },
                {
                    "title": "Cloud DevOps Engineer",
                    "company_name": "StratoSys Infrastructure",
                    "description": (
                        "Looking for entry-level cloud engineers passionate about Linux "
                        "infrastructure, CI/CD pipeline automation, containerization with "
                        "Docker, and cloud deployments on AWS."
                    ),
                    "location": "Remote",
                    "job_type": "Full-time",
                    "salary_range": "11 - 15 LPA",
                    "minimum_qualification": "B.Tech CSE / IT",
                    "experience_required": "Fresher / 0-1 yr",
                    "deadline": datetime.now(timezone.utc) + timedelta(days=20),
                    "required_skills": ["Linux", "Docker", "Git", "Python"],
                    "preferred_skills": ["AWS", "Kubernetes", "CI/CD"],
                },
            ]

            for jd in jobs_data:
                job = Job(
                    title=jd["title"],
                    company_name=jd["company_name"],
                    description=jd["description"],
                    location=jd["location"],
                    job_type=jd["job_type"],
                    salary_range=jd["salary_range"],
                    minimum_qualification=jd["minimum_qualification"],
                    experience_required=jd["experience_required"],
                    deadline=jd["deadline"],
                    is_active=True,
                )
                db.add(job)
                db.flush()

                for r in jd["required_skills"]:
                    db.add(JobSkill(job_id=job.id, skill_name=r, is_required=True))
                for p in jd["preferred_skills"]:
                    db.add(JobSkill(job_id=job.id, skill_name=p, is_required=False))

            db.commit()
            print("Seeded 4 sample campus job opportunities.")

    except Exception as e:
        db.rollback()
        print(f"Error during seeding: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed_database()
