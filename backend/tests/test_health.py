from fastapi.testclient import TestClient

from speed_agent.main import create_app


def test_health():
    app = create_app()
    with TestClient(app) as client:
        response = client.get("/api/v1/health")

    assert response.status_code == 200
    assert response.json() == {
        "status": "ok",
        "app_name": "Speed Agent API",
        "app_version": "0.1.0",
        "debug": False,
        "api_prefix": "/api/v1",
        "core_origins": ["http://localhost:3000"],
    }
