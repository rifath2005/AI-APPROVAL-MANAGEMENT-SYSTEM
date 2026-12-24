"""Unit and integration tests for the background reminder sweep scheduler."""

import time
from app import create_app
from app.scheduler import get_scheduler_status, start_scheduler, stop_scheduler


def test_scheduler_lifecycle(tmp_path):
    """Verify background scheduler start, status reporting, and clean shutdown."""
    app = create_app({
        "TESTING": False,
        "DATABASE_PATH": str(tmp_path / "sched_test.db"),
        "UPLOAD_DIR": str(tmp_path / "uploads"),
        "LOG_DIR": str(tmp_path / "logs"),
        "SUPABASE_URL": "",
        "SUPABASE_KEY": "",
    })

    # Initially not started
    stop_scheduler()
    status = get_scheduler_status()
    assert status["is_running"] is False

    # Start with short interval
    started = start_scheduler(app, interval_seconds=1)
    assert started is True
    status = get_scheduler_status()
    assert status["is_running"] is True

    # Starting again should be idempotent
    started_again = start_scheduler(app, interval_seconds=1)
    assert started_again is False

    # Allow worker to run one cycle
    time.sleep(1.5)

    # Clean shutdown
    stop_scheduler()
    status = get_scheduler_status()
    assert status["is_running"] is False


def test_health_endpoint_includes_scheduler(client):
    """Verify GET /api/health includes scheduler metadata."""
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.get_json()
    assert data["status"] == "ok"
    assert "scheduler" in data
    assert "is_running" in data["scheduler"]
