from fastapi.testclient import TestClient
from app.main import app


def test_openapi_oauth2_token_url():
    with TestClient(app) as client:
        res = client.get("/openapi.json")
        assert res.status_code == 200
        schema = res.json()
        oauth_scheme = schema["components"]["securitySchemes"]["OAuth2PasswordBearer"]
        assert oauth_scheme["flows"]["password"]["tokenUrl"] == "/api/auth/token"


def test_oauth2_form_login_student_and_protected_access():
    with TestClient(app) as client:
        token_res = client.post(
            "/api/auth/token",
            data={
                "username": "rahul.sharma@college.edu",
                "password": "Student@123456",
            },
        )
        assert token_res.status_code == 200
        payload = token_res.json()
        assert "access_token" in payload
        assert payload["token_type"] == "bearer"
        assert payload["role"] == "student"

        headers = {"Authorization": f"Bearer {payload['access_token']}"}
        me_res = client.get("/api/auth/me", headers=headers)
        assert me_res.status_code == 200
        assert me_res.json()["email"] == "rahul.sharma@college.edu"

        profile_res = client.get("/api/students/profile", headers=headers)
        assert profile_res.status_code == 200
        assert profile_res.json()["full_name"] == "Rahul Sharma"


def test_oauth2_form_login_admin_and_protected_access():
    with TestClient(app) as client:
        token_res = client.post(
            "/api/auth/token",
            data={
                "username": "admin@careerconnect.edu",
                "password": "Admin@123456",
            },
        )
        assert token_res.status_code == 200
        payload = token_res.json()
        assert "access_token" in payload
        assert payload["token_type"] == "bearer"
        assert payload["role"] == "admin"

        headers = {"Authorization": f"Bearer {payload['access_token']}"}
        dash_res = client.get("/api/admin/dashboard", headers=headers)
        assert dash_res.status_code == 200
        assert "total_registered_students" in dash_res.json()


def test_oauth2_form_login_invalid_credentials():
    with TestClient(app) as client:
        bad_pw = client.post(
            "/api/auth/token",
            data={
                "username": "rahul.sharma@college.edu",
                "password": "WrongPassword123",
            },
        )
        assert bad_pw.status_code == 401

        unknown_user = client.post(
            "/api/auth/token",
            data={
                "username": "nobody@college.edu",
                "password": "Student@123456",
            },
        )
        assert unknown_user.status_code == 401


def test_protected_endpoint_rejects_missing_or_invalid_token():
    with TestClient(app) as client:
        missing = client.get("/api/auth/me")
        assert missing.status_code == 401

        invalid = client.get(
            "/api/auth/me",
            headers={"Authorization": "Bearer invalid.jwt.token"},
        )
        assert invalid.status_code == 401
