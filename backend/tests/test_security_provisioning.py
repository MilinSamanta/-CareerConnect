import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

import app.models  # noqa: F401
import seed_data
from app.database import Base, get_db
from app.main import app
from app.models.job import Job
from app.models.user import User
from app.utils.security import verify_password
from scripts.create_admin import provision_admin, validate_password_strength


@pytest.fixture()
def isolated_db_session(tmp_path):
    db_url = f"sqlite:///{(tmp_path / 'test_security.db').as_posix()}"
    engine = create_engine(db_url, connect_args={"check_same_thread": False})
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)
    session = TestingSessionLocal()
    try:
        yield session, TestingSessionLocal
    finally:
        session.close()
        engine.dispose()


@pytest.mark.parametrize(
    "weak_password",
    [
        "short1!A",
        "alllowercase123!",
        "ALLUPPERCASE123!",
        "NoDigitsHere!!",
        "NoSpecialChars123",
        " leadingspace123!A",
        "adminuserPass123!",  # contains email local part
    ],
)
def test_admin_password_strength_validation(weak_password: str):
    with pytest.raises(ValueError):
        validate_password_strength(weak_password, email="adminuser@careerconnect.edu")


def test_provision_admin_creates_hashed_admin(isolated_db_session):
    db, _ = isolated_db_session
    secret_pw = "CampusPlacement#2026!"

    user, action = provision_admin(
        db,
        email="Officer.Test@CareerConnect.edu",
        full_name="Placement Officer",
        password=secret_pw,
    )

    assert action == "created"
    assert user.email == "officer.test@careerconnect.edu"
    assert user.role == "admin"
    assert user.is_active is True
    assert user.hashed_password != secret_pw
    assert verify_password(secret_pw, user.hashed_password)

    # Re-running for an existing admin returns already_admin without downgrading
    existing, second_action = provision_admin(
        db,
        email="officer.test@careerconnect.edu",
        full_name="Placement Officer",
        password=secret_pw,
    )
    assert second_action == "already_admin"
    assert existing.id == user.id


def test_provision_admin_requires_confirmation_to_promote_student(isolated_db_session):
    db, _ = isolated_db_session
    student = User(
        email="student.promo@college.edu",
        hashed_password="placeholder_hash_value",
        full_name="Student User",
        role="student",
        is_active=True,
    )
    db.add(student)
    db.commit()

    new_pw = "PromotedOfficer#2026!"

    with pytest.raises(PermissionError, match="Explicit confirmation is required"):
        provision_admin(
            db,
            email="student.promo@college.edu",
            full_name="Promoted Officer",
            password=new_pw,
            confirm_promote=False,
        )

    db.refresh(student)
    assert student.role == "student"

    promoted, action = provision_admin(
        db,
        email="student.promo@college.edu",
        full_name="Promoted Officer",
        password=new_pw,
        confirm_promote=True,
    )
    assert action == "promoted"
    assert promoted.role == "admin"
    assert verify_password(new_pw, promoted.hashed_password)


def test_seed_data_blocked_in_production(monkeypatch):
    monkeypatch.setattr(seed_data.settings, "ENVIRONMENT", "production")
    with pytest.raises(RuntimeError, match="restricted to local development"):
        seed_data.seed_database()


def test_public_register_always_assigns_student_role(isolated_db_session):
    db, TestingSessionLocal = isolated_db_session

    def override_get_db():
        s = TestingSessionLocal()
        try:
            yield s
        finally:
            s.close()

    app.dependency_overrides[get_db] = override_get_db
    try:
        with TestClient(app) as client:
            res = client.post(
                "/api/auth/register",
                json={
                    "full_name": "Attempted Admin",
                    "email": "new.student@college.edu",
                    "password": "StudentPass#2026",
                    "confirm_password": "StudentPass#2026",
                    "college_name": "NIT Test",
                    "department": "Computer Science & Engineering",
                    "graduation_year": 2026,
                    "role": "admin",
                },
            )
            assert res.status_code == 201
            assert res.json()["role"] == "student"

        created = db.query(User).filter(User.email == "new.student@college.edu").first()
        assert created is not None
        assert created.role == "student"
    finally:
        app.dependency_overrides.clear()


def test_student_cannot_create_update_or_delete_jobs(isolated_db_session):
    db, TestingSessionLocal = isolated_db_session

    # Seed one job directly in isolated DB
    job = Job(
        title="Backend Intern",
        company_name="Acme Corp",
        description="Build internal APIs and write unit tests.",
        location="Remote",
        job_type="Internship",
        is_active=True,
    )
    db.add(job)
    db.commit()
    db.refresh(job)

    def override_get_db():
        s = TestingSessionLocal()
        try:
            yield s
        finally:
            s.close()

    app.dependency_overrides[get_db] = override_get_db
    try:
        with TestClient(app) as client:
            reg_res = client.post(
                "/api/auth/register",
                json={
                    "full_name": "RBAC Student",
                    "email": "rbac.student@college.edu",
                    "password": "StudentPass#2026",
                    "confirm_password": "StudentPass#2026",
                    "college_name": "NIT Test",
                    "department": "Computer Science & Engineering",
                    "graduation_year": 2026,
                },
            )
            assert reg_res.status_code == 201
            headers = {"Authorization": f"Bearer {reg_res.json()['access_token']}"}

            create_res = client.post(
                "/api/jobs",
                headers=headers,
                json={
                    "title": "Unauthorized Job",
                    "company_name": "Fake Corp",
                    "description": "Should be rejected by require_admin.",
                    "location": "Remote",
                    "job_type": "Full-time",
                    "required_skills": ["Python"],
                },
            )
            assert create_res.status_code == 403

            update_res = client.put(
                f"/api/jobs/{job.id}",
                headers=headers,
                json={"title": "Tampered Title"},
            )
            assert update_res.status_code == 403

            delete_res = client.delete(f"/api/jobs/{job.id}", headers=headers)
            assert delete_res.status_code == 403
    finally:
        app.dependency_overrides.clear()
