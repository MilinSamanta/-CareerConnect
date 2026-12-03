import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import sessionmaker

import app.models  # noqa: F401
from app.database import Base, get_db
from app.main import app
from app.models.learning_progress import LearningStepProgress
from app.models.student import StudentProfile
from app.models.user import User
from app.utils.security import get_password_hash


def _setup_isolated_db(tmp_path, db_name: str):
    db_url = f"sqlite:///{(tmp_path / db_name).as_posix()}"
    engine = create_engine(db_url, connect_args={"check_same_thread": False})
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)
    return engine, TestingSessionLocal


def _create_user(db, email: str, role: str, full_name: str) -> int:
    user = User(
        email=email,
        hashed_password=get_password_hash("StrongPass#2026!"),
        full_name=full_name,
        role=role,
        is_active=True,
    )
    db.add(user)
    db.flush()
    if role == "student":
        db.add(
            StudentProfile(
                user_id=user.id,
                college_name="NIT Test",
                department="Computer Science & Engineering",
                graduation_year=2026,
            )
        )
    db.commit()
    return user.id


def test_learning_progress_crud_aliases_duplicates_and_persistence(tmp_path):
    engine, TestingSessionLocal = _setup_isolated_db(tmp_path, "progress_crud.db")
    db = TestingSessionLocal()
    try:
        student_id = _create_user(
            db,
            email="progress.a@college.edu",
            role="student",
            full_name="Student Progress A",
        )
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
                json={"email": "progress.a@college.edu", "password": "StrongPass#2026!"},
            )
            assert login_res.status_code == 200
            headers = {"Authorization": f"Bearer {login_res.json()['access_token']}"}

            # Initial empty progress
            all_res = client.get("/api/learning-progress", headers=headers)
            assert all_res.status_code == 200
            assert all_res.json() == {
                "items": [],
                "total_roadmaps_tracked": 0,
                "total_completed_roadmaps": 0,
            }

            initial_ps = client.get(
                "/api/learning-progress/roadmap",
                params={"skill": "Problem Solving"},
                headers=headers,
            )
            assert initial_ps.status_code == 200
            ps_body = initial_ps.json()
            assert ps_body["roadmap_key"] == "problem_solving"
            assert ps_body["total_steps"] == 8
            assert ps_body["completed_steps"] == 0
            assert ps_body["progress_percentage"] == 0.0
            assert ps_body["is_completed"] is False
            assert ps_body["next_incomplete_step_id"] == "step-1"

            # Mark step-1 and step-3 complete
            r1 = client.post(
                "/api/learning-progress/steps/complete",
                json={"skill_name": "Problem Solving", "step_id": "step-1"},
                headers=headers,
            )
            assert r1.status_code == 200
            assert r1.json()["completed_steps"] == 1
            assert r1.json()["progress_percentage"] == 12.5

            r3 = client.post(
                "/api/learning-progress/steps/complete",
                json={"skill_name": "Problem Solving", "step_id": "step-3"},
                headers=headers,
            )
            assert r3.status_code == 200
            d3 = r3.json()
            assert d3["completed_steps"] == 2
            assert d3["completed_step_ids"] == ["step-1", "step-3"]
            assert d3["progress_percentage"] == 25.0
            assert d3["next_incomplete_step_id"] == "step-2"
            assert d3["last_updated_at"] is not None

            # Idempotent re-completion prevents duplicates
            dup_res = client.post(
                "/api/learning-progress/steps/complete",
                json={"skill_name": "DSA", "step_id": "step-1"},
                headers=headers,
            )
            assert dup_res.status_code == 200
            assert dup_res.json()["completed_steps"] == 2

            # Alias lookup returns identical progress state
            alias_res = client.get(
                "/api/learning-progress/roadmap",
                params={"skill": "Data Structures and Algorithms"},
                headers=headers,
            )
            assert alias_res.status_code == 200
            assert alias_res.json()["roadmap_key"] == "problem_solving"
            assert alias_res.json()["completed_step_ids"] == ["step-1", "step-3"]

            # Mark step-3 incomplete
            uncheck_res = client.post(
                "/api/learning-progress/steps/incomplete",
                json={"skill_name": "Problem Solving", "step_id": "step-3"},
                headers=headers,
            )
            assert uncheck_res.status_code == 200
            assert uncheck_res.json()["completed_step_ids"] == ["step-1"]
            assert uncheck_res.json()["completed_steps"] == 1
            assert uncheck_res.json()["progress_percentage"] == 12.5
            assert uncheck_res.json()["next_incomplete_step_id"] == "step-2"

            # Complete all remaining steps across aliases -> 100% completion
            for step_num in range(2, 9):
                res = client.post(
                    "/api/learning-progress/steps/complete",
                    json={"skill_name": "Algorithmic Problem Solving", "step_id": f"step-{step_num}"},
                    headers=headers,
                )
                assert res.status_code == 200

            final_ps = client.get(
                "/api/learning-progress/roadmap",
                params={"skill": "Problem Solving"},
                headers=headers,
            )
            assert final_ps.status_code == 200
            final_data = final_ps.json()
            assert final_data["completed_steps"] == 8
            assert final_data["total_steps"] == 8
            assert final_data["progress_percentage"] == 100.0
            assert final_data["is_completed"] is True
            assert final_data["next_incomplete_step_id"] is None

            # Simulate logout & fresh login session persistence
            relogin_res = client.post(
                "/api/auth/login",
                json={"email": "progress.a@college.edu", "password": "StrongPass#2026!"},
            )
            assert relogin_res.status_code == 200
            new_headers = {"Authorization": f"Bearer {relogin_res.json()['access_token']}"}
            persisted_all = client.get("/api/learning-progress", headers=new_headers)
            assert persisted_all.status_code == 200
            all_body = persisted_all.json()
            assert all_body["total_roadmaps_tracked"] == 1
            assert all_body["total_completed_roadmaps"] == 1
            assert all_body["items"][0]["skill_name"] == "Problem Solving"
            assert all_body["items"][0]["is_completed"] is True

        # Database unique constraint strictly blocks duplicate rows
        check_db = TestingSessionLocal()
        try:
            row_count = (
                check_db.query(LearningStepProgress)
                .filter(
                    LearningStepProgress.student_id == student_id,
                    LearningStepProgress.roadmap_key == "problem_solving",
                    LearningStepProgress.step_id == "step-1",
                )
                .count()
            )
            assert row_count == 1

            check_db.add(
                LearningStepProgress(
                    student_id=student_id,
                    roadmap_key="problem_solving",
                    step_id="step-1",
                    is_completed=True,
                )
            )
            with pytest.raises(IntegrityError):
                check_db.commit()
            check_db.rollback()
        finally:
            check_db.close()
    finally:
        app.dependency_overrides.clear()
        engine.dispose()


def test_learning_progress_isolation_authorization_and_validation(tmp_path):
    engine, TestingSessionLocal = _setup_isolated_db(tmp_path, "progress_security.db")
    db = TestingSessionLocal()
    try:
        _create_user(db, email="iso.a@college.edu", role="student", full_name="Student A")
        _create_user(db, email="iso.b@college.edu", role="student", full_name="Student B")
        _create_user(db, email="iso.admin@college.edu", role="admin", full_name="Admin User")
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
            # 1. Unauthorized access rejected with 401
            assert client.get("/api/learning-progress").status_code == 401
            assert client.get("/api/learning-progress/roadmap", params={"skill": "Python"}).status_code == 401
            assert (
                client.post(
                    "/api/learning-progress/steps/complete",
                    json={"skill_name": "Python", "step_id": "step-1"},
                ).status_code
                == 401
            )
            assert (
                client.post(
                    "/api/learning-progress/steps/incomplete",
                    json={"skill_name": "Python", "step_id": "step-1"},
                ).status_code
                == 401
            )

            # 2. Non-student (admin) rejected with 403
            admin_token = client.post(
                "/api/auth/login",
                json={"email": "iso.admin@college.edu", "password": "StrongPass#2026!"},
            ).json()["access_token"]
            admin_headers = {"Authorization": f"Bearer {admin_token}"}
            assert client.get("/api/learning-progress", headers=admin_headers).status_code == 403

            # Login both students
            token_a = client.post(
                "/api/auth/login",
                json={"email": "iso.a@college.edu", "password": "StrongPass#2026!"},
            ).json()["access_token"]
            token_b = client.post(
                "/api/auth/login",
                json={"email": "iso.b@college.edu", "password": "StrongPass#2026!"},
            ).json()["access_token"]
            headers_a = {"Authorization": f"Bearer {token_a}"}
            headers_b = {"Authorization": f"Bearer {token_b}"}

            # 3. Student A marks Python steps complete
            res_a = client.post(
                "/api/learning-progress/steps/complete",
                json={"skill_name": "Python", "step_id": "step-1"},
                headers=headers_a,
            )
            assert res_a.status_code == 200
            assert res_a.json()["completed_steps"] == 1

            # 4. Student B sees completely isolated empty progress and cannot alter Student A's progress
            all_b = client.get("/api/learning-progress", headers=headers_b)
            assert all_b.status_code == 200
            assert all_b.json()["items"] == []

            py_b = client.get(
                "/api/learning-progress/roadmap",
                params={"skill": "Python"},
                headers=headers_b,
            )
            assert py_b.status_code == 200
            assert py_b.json()["completed_steps"] == 0

            uncheck_b = client.post(
                "/api/learning-progress/steps/incomplete",
                json={"skill_name": "Python", "step_id": "step-1"},
                headers=headers_b,
            )
            assert uncheck_b.status_code == 200
            assert uncheck_b.json()["completed_steps"] == 0

            # Student A still has Python step-1 intact
            py_a = client.get(
                "/api/learning-progress/roadmap",
                params={"skill": "Python"},
                headers=headers_a,
            )
            assert py_a.status_code == 200
            assert py_a.json()["completed_steps"] == 1
            assert py_a.json()["completed_step_ids"] == ["step-1"]

            # 5. Invalid step identifiers & validation errors
            bad_step_complete = client.post(
                "/api/learning-progress/steps/complete",
                json={"skill_name": "Python", "step_id": "step-99"},
                headers=headers_a,
            )
            assert bad_step_complete.status_code == 400

            bad_step_zero = client.post(
                "/api/learning-progress/steps/incomplete",
                json={"skill_name": "Problem Solving", "step_id": "step-0"},
                headers=headers_a,
            )
            assert bad_step_zero.status_code == 400

            blank_payload = client.post(
                "/api/learning-progress/steps/complete",
                json={"skill_name": "   ", "step_id": "step-1"},
                headers=headers_a,
            )
            assert blank_payload.status_code == 422

            # Uncurated custom track supports 3 fallback steps and rejects step-4
            custom_ok = client.post(
                "/api/learning-progress/steps/complete",
                json={"skill_name": "CustomInternalTool", "step_id": "step-1"},
                headers=headers_a,
            )
            assert custom_ok.status_code == 200
            assert custom_ok.json()["total_steps"] == 3
            assert custom_ok.json()["completed_steps"] == 1

            custom_bad = client.post(
                "/api/learning-progress/steps/complete",
                json={"skill_name": "CustomInternalTool", "step_id": "step-4"},
                headers=headers_a,
            )
            assert custom_bad.status_code == 400
    finally:
        app.dependency_overrides.clear()
        engine.dispose()
