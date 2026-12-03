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
    build_roadmap_for_skill,
    build_roadmaps_for_skills,
    is_valid_https_url,
    perform_skill_gap_analysis,
)
from app.utils.security import get_password_hash


def test_all_curated_guides_have_valid_https_urls_and_steps():
    assert len(CURATED_LEARNING_GUIDES) >= 25
    for skill, guide in CURATED_LEARNING_GUIDES.items():
        assert is_valid_https_url(guide["url"]), f"Invalid URL for {skill}: {guide['url']}"
        assert "developer.mozilla.org/en-US/search" not in guide["url"]
        assert len(guide["steps"]) >= 2
        assert bool(guide["exercise"])
        for res in guide.get("resources", []):
            assert is_valid_https_url(res.get("url")), f"Invalid resource URL for {skill}: {res}"
            assert bool(res.get("title")) and bool(res.get("source"))


def test_problem_solving_guide_structure_and_resources():
    roadmap = build_roadmap_for_skill("Problem Solving", rank=1)
    assert roadmap.skill_name == "Problem Solving"
    assert roadmap.is_curated is True
    assert "No curated official link is registered" not in roadmap.learning_guide
    assert is_valid_https_url(roadmap.documentation_url)
    assert len(roadmap.learning_steps) == 8

    joined_steps = " ".join(roadmap.learning_steps).lower()
    expected_topics = [
        "fundamentals",
        "time and space complexity",
        "arrays and strings",
        "searching and sorting",
        "hash maps and sets",
        "recursion",
        "basic data structures",
        "common algorithmic patterns",
    ]
    for topic in expected_topics:
        assert topic in joined_steps, f"Missing learning path topic: {topic}"

    resource_urls = [r.url for r in roadmap.additional_resources]
    assert len(resource_urls) >= 4
    assert all(is_valid_https_url(url) for url in resource_urls)
    assert any("visualgo.net" in url for url in resource_urls)
    assert any("docs.python.org" in url for url in resource_urls)
    assert any("ocw.mit.edu" in url or "runestone.academy" in url for url in resource_urls)

    assert bool(roadmap.practical_exercise)
    assert len(roadmap.practical_exercises) >= 3
    assert all("expected outcome:" in ex.lower() for ex in roadmap.practical_exercises)


def test_problem_solving_aliases_map_to_same_guide_without_duplicates():
    aliases = [
        "Problem Solving",
        "Data Structures and Algorithms",
        "DSA",
        "Algorithmic Problem Solving",
        "Data Structures",
        "Algorithms",
    ]
    baseline = build_roadmap_for_skill("Problem Solving", rank=1)
    for alias in aliases:
        rm = build_roadmap_for_skill(alias, rank=1)
        assert rm.skill_name == alias
        assert rm.is_curated is True
        assert rm.documentation_url == baseline.documentation_url
        assert rm.learning_guide == baseline.learning_guide
        assert rm.learning_steps == baseline.learning_steps
        assert rm.practical_exercise == baseline.practical_exercise
        assert rm.practical_exercises == baseline.practical_exercises
        assert rm.additional_resources == baseline.additional_resources

    deduped = build_roadmaps_for_skills(aliases + ["Python", "Postgres", "PostgreSQL"])
    assert [r.skill_name for r in deduped] == ["Problem Solving", "Python", "Postgres"]

    reversed_order = build_roadmaps_for_skills(["DSA", "Problem Solving", "Python"])
    assert [r.skill_name for r in reversed_order] == ["DSA", "Python"]
    assert reversed_order[0].is_curated is True
    assert reversed_order[0].documentation_url == baseline.documentation_url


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

            # 4. Alias deduplication & Problem Solving HTTP response check
            ps_res = client.get(
                "/api/matching/skills/roadmaps",
                params={
                    "skills": "Problem Solving,DSA,Data Structures and Algorithms,Algorithmic Problem Solving,Python"
                },
                headers=headers,
            )
            assert ps_res.status_code == 200
            ps_data = ps_res.json()
            assert [r["skill_name"] for r in ps_data] == ["Problem Solving", "Python"]
            ps_card = ps_data[0]
            assert ps_card["is_curated"] is True
            assert ps_card["documentation_url"].startswith("https://")
            assert len(ps_card["learning_steps"]) == 8
            assert len(ps_card["practical_exercises"]) >= 3
            assert len(ps_card["additional_resources"]) >= 4

            # 5. Global gap-analysis endpoint remains intact
            gap_res = client.get("/api/matching/skills/gap-analysis", headers=headers)
            assert gap_res.status_code == 200
            gap_data = gap_res.json()
            assert len(gap_data["recommended_roadmaps"]) == 8
            assert len(gap_data["market_in_demand_skills"]) == 10
    finally:
        app.dependency_overrides.clear()
        engine.dispose()


def test_global_gap_analysis_deduplicates_problem_solving_aliases(tmp_path):
    db_url = f"sqlite:///{(tmp_path / 'test_gap_alias.db').as_posix()}"
    engine = create_engine(db_url, connect_args={"check_same_thread": False})
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    db = TestingSessionLocal()
    try:
        student = User(
            email="gap.alias@college.edu",
            hashed_password=get_password_hash("StudentPass#2026!"),
            full_name="Gap Alias Student",
            role="student",
            is_active=True,
        )
        db.add(student)
        db.flush()
        db.add(
            StudentProfile(
                user_id=student.id,
                college_name="NIT Test",
                department="CSE",
                graduation_year=2026,
            )
        )

        job = Job(
            title="SDE I",
            company_name="AlgoCorp",
            description="Strong DSA & problem-solving fundamentals required.",
            location="Bengaluru",
            job_type="Full-time",
            is_active=True,
        )
        db.add(job)
        db.flush()
        for skill in ["Problem Solving", "DSA", "Data Structures and Algorithms", "Python"]:
            db.add(JobSkill(job_id=job.id, skill_name=skill, is_required=True))
        db.commit()

        analysis = perform_skill_gap_analysis(student_id=student.id, db=db)
        roadmap_names = [r.skill_name for r in analysis.recommended_roadmaps]
        assert len(roadmap_names) == 2
        assert "Python" in roadmap_names
        ps_count = sum(
            1
            for r in analysis.recommended_roadmaps
            if r.skill_name in {"Problem Solving", "DSA", "Data Structures and Algorithms"}
        )
        assert ps_count == 1
    finally:
        db.close()
        engine.dispose()
