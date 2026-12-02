from fastapi.testclient import TestClient
from app.main import app

def test_health_check():
    with TestClient(app) as client:
        res = client.get("/api/health")
        assert res.status_code == 200
        assert res.json()["status"] == "ok"

def test_admin_login():
    with TestClient(app) as client:
        res = client.post("/api/auth/login", json={
            "email": "admin@careerconnect.edu",
            "password": "Admin@123456"
        })
        assert res.status_code == 200
        data = res.json()
        assert "access_token" in data
        assert data["role"] == "admin"

def test_student_login():
    with TestClient(app) as client:
        res = client.post("/api/auth/login", json={
            "email": "rahul.sharma@college.edu",
            "password": "Student@123456"
        })
        assert res.status_code == 200
        data = res.json()
        assert "access_token" in data
        assert data["role"] == "student"

def test_jobs_list():
    with TestClient(app) as client:
        res = client.get("/api/jobs")
        assert res.status_code == 200
        jobs = res.json()
        assert len(jobs) >= 4
        assert any(j["title"] == "Graduate Software Engineer (Backend)" for j in jobs)

def test_student_profile_and_matching():
    with TestClient(app) as client:
        # 1. Login as student
        login_res = client.post("/api/auth/login", json={
            "email": "rahul.sharma@college.edu",
            "password": "Student@123456"
        })
        token = login_res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # 2. Get profile
        prof_res = client.get("/api/students/profile", headers=headers)
        assert prof_res.status_code == 200
        assert prof_res.json()["full_name"] == "Rahul Sharma"

        # 3. Get matching recommendations
        match_res = client.get("/api/matching/recommendations", headers=headers)
        assert match_res.status_code == 200
        matches = match_res.json()
        assert len(matches) >= 1
        # Student has Python, FastAPI, SQL, Git -> Software Engineer requires Python, FastAPI, SQL, Git -> 100% match!
        be_match = next((m for m in matches if "Backend" in m["job_title"]), None)
        assert be_match is not None
        assert be_match["match_percentage"] == 100.0


def test_admin_student_detail_and_jobs_include_inactive():
    with TestClient(app) as client:
        login_res = client.post("/api/auth/login", json={
            "email": "admin@careerconnect.edu",
            "password": "Admin@123456"
        })
        assert login_res.status_code == 200
        headers = {"Authorization": f"Bearer {login_res.json()['access_token']}"}

        students_res = client.get("/api/admin/students", headers=headers)
        assert students_res.status_code == 200
        roster = students_res.json()
        assert len(roster) >= 1

        detail_res = client.get(f"/api/admin/students/{roster[0]['id']}", headers=headers)
        assert detail_res.status_code == 200
        detail = detail_res.json()
        assert "skills" in detail
        assert "applications" in detail

        jobs_res = client.get("/api/jobs?include_inactive=true", headers=headers)
        assert jobs_res.status_code == 200
        assert len(jobs_res.json()) >= 4
