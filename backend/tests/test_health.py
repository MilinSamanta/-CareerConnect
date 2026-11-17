from fastapi.testclient import TestClient
from app.main import app

def test_root_endpoint():
    with TestClient(app) as client:
        response = client.get("/")
        assert response.status_code == 200
        data = response.json()
        assert "CareerConnect API" in data["message"]
        assert data["health_check"] == "/api/health"

def test_health_endpoint():
    with TestClient(app) as client:
        response = client.get("/api/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "ok"
        assert data["app_name"] == "CareerConnect API"
        assert "version" in data
        assert "database" in data
        assert "timestamp" in data
