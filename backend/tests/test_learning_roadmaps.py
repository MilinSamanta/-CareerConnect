from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

import app.models  # noqa: F401
from app.database import Base, get_db
from app.main import app
from app.models.job import Job, JobSkill
from app.models.student import StudentProfile
from app.models.user import User
from app.services.matching_service import (
    CURATED_LEARNING_GUIDES,
    build_roadmaps_for_skills,
    is_valid_https_url,
)
from app.utils.security import get_password_hash


def test_all_curated_guides_have_valid_https_urls_and_steps():
    assert len(CURATED_LEARNING_GUIDES) >= 25
    for skill, guide in CURATED_LEARNING_GUIDES.items():
        assert is_valid_https_url(guide["url"]), f"Invalid URL for {skill}: {guide['url']}"
        assert "developer.mozilla.org/en-US/search" not in guide["url"]
        assert len(guide["steps"]) >= 2
        assert bool(guide["exercise"])


def test_build_roadmaps_for_skills_does_not_cap_at_eight_and_handles_invalid_inputs():
    raw = [
        "Python",
        "Docker",
        "Kubernetes",
        "HTML",
        "CSS",
        "Excel",
        "Linux",
        "PostgreSQL",
        "TypeScript",
        "AWS",
        "CustomProprietaryTool",
        "python",  # duplicate (case-insensitive)
        "",        # empty
        "   ",     # whitespace
        "x" * 120, # overly long garbage token
    ]
    roadmaps = build_roadmaps_for_skills(raw)
    assert len(roadmaps) == 11
    names = [r.skill_name for r in roadmaps]
    assert "AWS" in names
    assert "TypeScript" in names
    assert "CustomProprietaryTool" in names

    # Curated Excel should point to Microsoft Support, not MDN search
    excel = next(r for r in roadmaps if r.skill_name == "Excel")
    assert excel.is_curated is True
    assert excel.documentation_url == "https://support.microsoft.com/en-us/excel"
    assert len(excel.learning_steps) >= 2
    assert excel.practical_exercise

    # Uncurated skills should not get fake MDN search URLs
    custom = next(r for r in roadmaps if r.skill_name == "CustomProprietaryTool")
    assert custom.is_curated is False
    assert custom.documentation_url is None
    assert len(custom.learning_steps) >= 2


def test_roadmaps_and_gap_analysis_endpoints(tmp_path):
    db_url = f"sqlite:///{(tmp_path / 'test_roadmaps.db').as_posix()}"
    engine = create_engine(db_url, connect_args={"check_same_thread": False})
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    db = TestingSessionLocal()
    try:
        student = User(
            email="roadmap.student@college.edu",
            hashed_password=get_password_hash("StudentPass#2026!"),
            full_name="Roadmap Student",
            role="student",
            is_active=True,
        )
        db.add(student)
        db.flush()

        profile = StudentProfile(
            user_id=student.id,
            college_name="NIT Test",
            department="Computer Science & Engineering",
            graduation_year=2026,
        )
        db.add(profile)
        db.flush()

        # Job with 10 required skills so >8 missing skills can be verified
        job = Job(
            title="Full Stack Cloud Engineer",
            company_name="CloudCo",
            description="End-to-end engineering across frontend, backend, data, and DevOps.",
            location="Remote",
            job_type="Full-time",
            is_active=True,
        )
        db.add(job)
        db.flush()

        req_skills = [
            "Python", "FastAPI", "React", "TypeScript", "SQL",
            "Docker", "Kubernetes", "Linux", "AWS", "Git",
        ]
        for s in req_skills:
            db.add(JobSkill(job_id=job.id, skill_name=s, is_required=True))
        db.commit()
        job_id = job.id
    finally:
        db.close()

    def override_get_db():
        s = TestingSessionLocal()
        try:
            yield s
        finally:
            s.close()

    app.dependency_overrides[get_db] = override_get_db
    try:
        with TestClient(app) as client:
            login_res = client.post(
                "/api/auth/login",
                json={
                    "email": "roadmap.student@college.edu",
                    "password": "StudentPass#2026!",
                },
            )
            assert login_res.status_code == 200
            headers = {"Authorization": f"Bearer {login_res.json()['access_token']}"}

            # 1. Job match exposes all 10 missing skills
            match_res = client.get(f"/api/matching/{job_id}", headers=headers)
            assert match_res.status_code == 200
            missing = match_res.json()["missing_skills"]
            assert len(missing) == 10

            # 2. Targeted roadmaps endpoint returns all 10 (not capped at 8)
            rm_res = client.get(
                "/api/matching/skills/roadmaps",
                params={"skills": ",".join(missing)},
                headers=headers,
            )
            assert rm_res.status_code == 200
            roadmaps = rm_res.json()
            assert len(roadmaps) == 10
            assert all(r["is_curated"] is True for r in roadmaps)
            assert all(r["documentation_url"].startswith("https://") for r in roadmaps)
            assert all(len(r["learning_steps"]) >= 2 for r in roadmaps)
            assert all(bool(r["practical_exercise"]) for r in roadmaps)

            # 3. Empty, invalid, oversized & uncurated skill handling
            empty_res = client.get("/api/matching/skills/roadmaps", headers=headers)
            assert empty_res.status_code == 200
            assert empty_res.json() == []

            blank_res = client.get(
                "/api/matching/skills/roadmaps",
                params={"skills": " , ,   ,"},
                headers=headers,
            )
            assert blank_res.status_code == 200
            assert blank_res.json() == []

            uncurated_res = client.get(
                "/api/matching/skills/roadmaps",
                params={"skills": f"{'x' * 90},QuantumZebraStack,Python,python"},
                headers=headers,
            )
            assert uncurated_res.status_code == 200
            uncurated_data = uncurated_res.json()
            assert [r["skill_name"] for r in uncurated_data] == ["QuantumZebraStack", "Python"]
            assert uncurated_data[0]["is_curated"] is False
            assert uncurated_data[0]["documentation_url"] is None
            assert len(uncurated_data[0]["learning_steps"]) >= 2
            assert uncurated_data[1]["is_curated"] is True
            assert uncurated_data[1]["documentation_url"].startswith("https://")

            # 4. Global gap-analysis endpoint remains intact
            gap_res = client.get("/api/matching/skills/gap-analysis", headers=headers)
            assert gap_res.status_code == 200
            gap_data = gap_res.json()
            assert len(gap_data["recommended_roadmaps"]) == 8
            assert len(gap_data["market_in_demand_skills"]) == 10
    finally:
        app.dependency_overrides.clear()
        engine.dispose()
        engine.dispose()
