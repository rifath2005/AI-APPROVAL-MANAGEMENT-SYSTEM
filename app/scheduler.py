"""Automated background scheduler for SLA reminders and deadline sweeps (FR-10).

Runs in-process on a free-tier background daemon thread with zero external dependencies.
"""

import logging
import os
import threading
import time

logger = logging.getLogger(__name__)

_scheduler_thread: threading.Thread | None = None
_stop_event = threading.Event()
_last_sweep_status: dict = {"last_run": None, "reminders_sent": 0, "escalated_count": 0}


def _sweep_worker(app, interval_seconds: int):
    """Worker loop that periodically triggers the reminder & SLA escalation sweep."""
    global _last_sweep_status
    logger.info("AMS Reminder Sweep background worker started (interval: %ds).", interval_seconds)

    while not _stop_event.is_set():
        # Sleep in short slices so process termination is immediate
        for _ in range(max(1, interval_seconds)):
            if _stop_event.is_set():
                break
            time.sleep(1)

        if _stop_event.is_set():
            break

        try:
            with app.app_context():
                from .db import get_db, utcnow_iso
                from .workflow_engine import run_reminder_sweep

                db = get_db()
                res = run_reminder_sweep(db)
                _last_sweep_status = {
                    "last_run": utcnow_iso(),
                    "reminders_sent": res.get("reminders_sent", 0),
                    "escalated_count": res.get("escalated_count", 0),
                    "checked_tasks": res.get("checked_tasks", 0),
                }
                if res.get("reminders_sent", 0) > 0 or res.get("escalated_count", 0) > 0:
                    logger.info(
                        "Automated reminder sweep executed: %d reminders sent, %d tasks escalated.",
                        res.get("reminders_sent", 0),
                        res.get("escalated_count", 0),
                    )
        except Exception as exc:
            logger.error("Error executing automated reminder sweep: %s", exc)


def start_scheduler(app, interval_seconds: int = 1800) -> bool:
    """Start background reminder sweep scheduler thread if not already running."""
    global _scheduler_thread
    if app.testing or app.config.get("DISABLE_BACKGROUND_SCHEDULER"):
        return False

    # In Werkzeug development reloader, only run in the spawned worker process
    if os.environ.get("WERKZEUG_RUN_MAIN") == "false":
        return False

    if _scheduler_thread is None or not _scheduler_thread.is_alive():
        _stop_event.clear()
        _scheduler_thread = threading.Thread(
            target=_sweep_worker,
            args=(app, interval_seconds),
            daemon=True,
            name="ams-reminder-sweep-scheduler",
        )
        _scheduler_thread.start()
        return True
    return False


def stop_scheduler():
    """Signal background scheduler thread to terminate cleanly."""
    global _scheduler_thread
    _stop_event.set()
    if _scheduler_thread and _scheduler_thread.is_alive():
        _scheduler_thread.join(timeout=2)
        _scheduler_thread = None


def get_scheduler_status() -> dict:
    """Return current background scheduler state and statistics."""
    global _scheduler_thread, _last_sweep_status
    is_running = _scheduler_thread is not None and _scheduler_thread.is_alive()
    return {
        "is_running": is_running,
        **_last_sweep_status,
    }
