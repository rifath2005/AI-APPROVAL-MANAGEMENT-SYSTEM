"""Reporting, analytics, predictions, optimization, audit trail, and health monitoring routes."""

import csv
import hashlib
import io
import json
from flask import Blueprint, Response, g, jsonify, request

from .ai_engine import ai_engine, analyze_workflows_and_rules, predict_bottlenecks_and_forecast
from .db import get_db
from .security import require_auth, require_roles
from .storage import get_storage_config
from .scheduler import get_scheduler_status

analytics_bp = Blueprint("analytics", __name__, url_prefix="/api")


@analytics_bp.route("/health", methods=["GET"])
def health():
    db = get_db()
    req_count = db.execute("SELECT COUNT(*) AS c FROM requests").fetchone()["c"]
    storage_cfg = get_storage_config(db)
    return jsonify({
        "status": "ok",
        "database": "sqlite_wal",
        "storage_backend": storage_cfg["backend"],
        "ai_model_trained": ai_engine.is_trained,
        "scheduler": get_scheduler_status(),
        "total_requests": req_count,
    })


@analytics_bp.route("/analytics/dashboard", methods=["GET"])
@require_auth
def dashboard_metrics():
    db = get_db()
    summary = db.execute(
        """
        SELECT
            COUNT(*) AS total_requests,
            COALESCE(SUM(CASE WHEN status IN ('pending', 'in_review', 'flagged') THEN 1 ELSE 0 END), 0) AS active_requests,
            COALESCE(SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END), 0) AS approved_requests,
            COALESCE(SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END), 0) AS rejected_requests,
            COALESCE(SUM(CASE WHEN status = 'flagged' OR is_anomaly = 1 THEN 1 ELSE 0 END), 0) AS anomaly_requests,
            COALESCE(SUM(CASE WHEN auto_approved = 1 THEN 1 ELSE 0 END), 0) AS auto_approved_requests,
            COALESCE(SUM(amount), 0) AS total_amount
        FROM requests
        """
    ).fetchone()

    avg_cycle = db.execute(
        "SELECT COALESCE(AVG(cycle_time_hours), 0) AS avg_h FROM approvals"
    ).fetchone()["avg_h"]

    by_type = [
        dict(r)
        for r in db.execute(
            """
            SELECT request_type, COUNT(*) AS count, COALESCE(SUM(amount), 0) AS total_amount,
                   SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) AS approved_count
            FROM requests
            GROUP BY request_type
            """
        ).fetchall()
    ]

    by_status = [
        dict(r)
        for r in db.execute(
            "SELECT status, COUNT(*) AS count FROM requests GROUP BY status"
        ).fetchall()
    ]

    total = summary["total_requests"] or 0
    approved = summary["approved_requests"] or 0
    auto_app = summary["auto_approved_requests"] or 0

    by_department = [
        dict(r)
        for r in db.execute(
            """
            SELECT COALESCE(department, 'General') AS department,
                   COUNT(*) AS count,
                   COALESCE(SUM(amount), 0) AS total_amount,
                   SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) AS approved_count,
                   SUM(CASE WHEN is_anomaly = 1 OR status = 'flagged' THEN 1 ELSE 0 END) AS anomaly_count
            FROM requests
            GROUP BY department
            ORDER BY count DESC
            """
        ).fetchall()
    ]

    if g.current_user["role"] in ("requester", "approver"):
        risk_breakdown = None
    else:
        risk_breakdown = {
            "low_risk": db.execute("SELECT COUNT(*) AS c FROM requests WHERE (ai_risk_score < 0.35 OR ai_risk_score IS NULL) AND is_anomaly = 0").fetchone()["c"],
            "medium_risk": db.execute("SELECT COUNT(*) AS c FROM requests WHERE ai_risk_score >= 0.35 AND ai_risk_score < 0.70 AND is_anomaly = 0").fetchone()["c"],
            "high_risk": db.execute("SELECT COUNT(*) AS c FROM requests WHERE ai_risk_score >= 0.70 OR is_anomaly = 1").fetchone()["c"],
        }

    sla_metrics = {
        "total_tasks": db.execute("SELECT COUNT(*) AS c FROM approval_tasks").fetchone()["c"],
        "completed_tasks": db.execute("SELECT COUNT(*) AS c FROM approval_tasks WHERE status IN ('approved', 'rejected')").fetchone()["c"],
        "overdue_tasks": db.execute("SELECT COUNT(*) AS c FROM approval_tasks WHERE status IN ('pending', 'waiting') AND due_at < datetime('now')").fetchone()["c"],
        "escalated_tasks": db.execute("SELECT COUNT(*) AS c FROM approval_tasks WHERE is_escalated = 1").fetchone()["c"],
    }

    financial_overview = {
        "total_amount": float(summary["total_amount"] or 0),
        "approved_amount": float(db.execute("SELECT COALESCE(SUM(amount), 0) AS a FROM requests WHERE status = 'approved'").fetchone()["a"]),
        "flagged_amount": float(db.execute("SELECT COALESCE(SUM(amount), 0) AS a FROM requests WHERE is_anomaly = 1 OR status = 'flagged'").fetchone()["a"]),
        "pending_amount": float(db.execute("SELECT COALESCE(SUM(amount), 0) AS a FROM requests WHERE status IN ('pending', 'in_review')").fetchone()["a"]),
    }

    return jsonify({
        "summary": {
            **dict(summary),
            "approval_rate_pct": round((approved / total) * 100, 1) if total else 0.0,
            "auto_approval_rate_pct": round((auto_app / total) * 100, 1) if total else 0.0,
            "avg_cycle_time_hours": round(float(avg_cycle), 2),
        },
        "by_type": by_type,
        "by_status": by_status,
        "by_department": by_department,
        "risk_breakdown": risk_breakdown,
        "sla_metrics": sla_metrics,
        "financial_overview": financial_overview,
    })


@analytics_bp.route("/analytics/predictions", methods=["GET"])
@require_roles("manager", "approver", "hr", "admin")
def predictions():
    return jsonify(predict_bottlenecks_and_forecast(get_db()))


@analytics_bp.route("/analytics/optimizations", methods=["GET"])
@require_roles("manager", "approver", "hr", "admin")
def optimizations():
    return jsonify(analyze_workflows_and_rules(get_db()))


@analytics_bp.route("/analytics/export.csv", methods=["GET"])
@require_roles("manager", "approver", "hr", "admin")
def export_csv():
    """Export filtered accounting and reconciliation records in CSV format."""
    db = get_db()
    status_filter = request.args.get("status")
    department_filter = request.args.get("department")
    type_filter = request.args.get("request_type")
    start_date = request.args.get("start_date")
    end_date = request.args.get("end_date")

    include_ai_cols = g.current_user["role"] != "approver"
    ai_select = "r.ai_recommendation, r.ai_risk_score, r.is_anomaly," if include_ai_cols else ""
    query = f"""
        SELECT r.id, u.username AS requester_username, u.full_name AS requester_name,
               r.department, r.request_type, r.title, r.amount, r.currency,
               COALESCE(r.amount_usd, r.amount) AS amount_usd,
               r.status, COALESCE(r.rejection_reason, '') AS rejection_reason,
               r.urgency, {ai_select}
               r.auto_approved, r.created_at, COALESCE(r.completed_at, '') AS completed_at
        FROM requests r
        JOIN users u ON u.id = r.requester_id
        WHERE (r.is_draft = 0 OR r.is_draft IS NULL)
    """
    params = []

    if status_filter:
        query += " AND r.status = ?"
        params.append(status_filter)
    if department_filter:
        query += " AND r.department = ?"
        params.append(department_filter)
    if type_filter:
        query += " AND r.request_type = ?"
        params.append(type_filter)
    if start_date:
        query += " AND date(r.created_at) >= date(?)"
        params.append(start_date)
    if end_date:
        query += " AND date(r.created_at) <= date(?)"
        params.append(end_date)

    query += " ORDER BY r.id DESC"
    rows = db.execute(query, params).fetchall()

    buf = io.StringIO()
    writer = csv.writer(buf)
    headers = [
        "Request ID", "Requester Username", "Requester Name", "Department",
        "Category", "Title", "Amount", "Currency", "Amount (USD)",
        "Status", "Rejection / Cancellation Reason", "Urgency",
    ]
    if include_ai_cols:
        headers.extend(["AI Recommendation", "AI Risk Score", "Anomaly Flag"])
    headers.extend(["Auto-Approved", "Created At", "Completed At"])
    writer.writerow(headers)
    for r in rows:
        writer.writerow(list(r))

    return Response(
        buf.getvalue(),
        mimetype="text/csv",
        headers={"Content-Disposition": "attachment; filename=approval_accounting_report.csv"},
    )


@analytics_bp.route("/audit", methods=["GET"])
@require_roles("admin")
def list_audit_logs():
    rows = get_db().execute("SELECT * FROM audit_logs ORDER BY id DESC LIMIT 100").fetchall()
    return jsonify({"audit_logs": [dict(r) for r in rows]})


@analytics_bp.route("/audit/verify", methods=["GET"])
@require_roles("admin")
def verify_audit_chain():
    """Verify SHA-256 hash chain integrity of audit_logs (FR-14)."""
    rows = get_db().execute("SELECT * FROM audit_logs ORDER BY id ASC").fetchall()
    if not rows:
        return jsonify({"valid": True, "entries_verified": 0, "genesis_intact": True})
    prev = rows[0]["prev_hash"]
    for r in rows:
        raw = f"{prev}|{r['created_at']}|{r['actor_id']}|{r['actor_username']}|{r['action']}|{r['entity_type']}|{r['entity_id']}|{r['details_json']}"
        expected = hashlib.sha256(raw.encode("utf-8")).hexdigest()
        if r["prev_hash"] != prev or r["entry_hash"] != expected:
            return jsonify({"valid": False, "broken_at_id": r["id"]}), 200
        prev = r["entry_hash"]
    return jsonify({"valid": True, "entries_verified": len(rows), "genesis_intact": rows[0]["prev_hash"] == "GENESIS"})


@analytics_bp.route("/analytics/role-dashboard", methods=["GET"])
@require_auth
def role_dashboard():
    """Return lightweight role-specific dashboard summary & queue items."""
    db = get_db()
    user = g.current_user
    role = user["role"]

    if role == "requester":
        stats = dict(
            db.execute(
                """
                SELECT COUNT(*) AS my_total,
                       COALESCE(SUM(CASE WHEN status IN ('pending', 'in_review', 'flagged') THEN 1 ELSE 0 END), 0) AS my_active,
                       COALESCE(SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END), 0) AS my_approved,
                       COALESCE(SUM(CASE WHEN auto_approved = 1 THEN 1 ELSE 0 END), 0) AS my_auto_approved
                FROM requests WHERE requester_id = ?
                """,
                (user["id"],),
            ).fetchone()
        )
        recent = [
            dict(r)
            for r in db.execute(
                """
                SELECT r.id, r.title, r.request_type, r.amount, r.currency, r.status, r.auto_approved,
                       r.created_at,
                       (SELECT t.stage_name FROM approval_tasks t WHERE t.request_id = r.id AND t.status = 'pending' ORDER BY t.stage_index ASC LIMIT 1) AS current_stage
                FROM requests r
                WHERE r.requester_id = ?
                ORDER BY r.id DESC LIMIT 8
                """,
                (user["id"],),
            ).fetchall()
        ]
        return jsonify({"role": role, "stats": stats, "items": recent})

    if role in ("manager", "approver", "hr"):
        queue = [
            dict(r)
            for r in db.execute(
                """
                SELECT r.id, r.title, r.request_type, r.amount, r.currency, r.status,
                       r.ai_recommendation, r.ai_risk_score, r.is_anomaly, t.stage_name, t.due_at,
                       u.full_name AS requester_name
                FROM approval_tasks t
                JOIN requests r ON r.id = t.request_id
                JOIN users u ON u.id = r.requester_id
                WHERE t.status = 'pending' AND t.assigned_role = ?
                ORDER BY r.is_anomaly DESC, r.id DESC LIMIT 15
                """,
                (role,),
            ).fetchall()
        ]
        if role == "approver":
            for item in queue:
                item["ai_recommendation"] = None
                item["ai_risk_score"] = None
        flagged_rows = db.execute(
            """
            SELECT r.id, r.title, r.request_type, r.amount, r.currency, r.status,
                   r.ai_recommendation, r.ai_risk_score, r.anomaly_score, r.anomaly_reasons_json,
                   r.ai_explanation, r.created_at, u.full_name AS requester_name, u.username AS requester_username
            FROM requests r
            JOIN users u ON u.id = r.requester_id
            WHERE r.is_anomaly = 1 OR r.status = 'flagged'
            ORDER BY r.id DESC LIMIT 15
            """
        ).fetchall()
        flagged = []
        for r in flagged_rows:
            item = dict(r)
            if role == "approver":
                item.pop("anomaly_reasons_json", None)
                item["ai_recommendation"] = None
                item["ai_risk_score"] = None
                item["anomaly_score"] = None
                item["anomaly_reasons"] = []
                item["ai_explanation"] = None
            else:
                item["anomaly_reasons"] = json.loads(item.pop("anomaly_reasons_json", "[]") or "[]")
            flagged.append(item)

        extra = {}
        if role == "hr":
            extra["leave_count"] = db.execute(
                "SELECT COUNT(*) AS c FROM requests WHERE request_type = 'leave_request'"
            ).fetchone()["c"]
            extra["user_count"] = db.execute("SELECT COUNT(*) AS c FROM users WHERE is_active = 1").fetchone()["c"]
            leave_pol = db.execute(
                "SELECT id, name, auto_approve_max_amount, require_attachment_above, max_allowed_amount, hr_allow_auto_approval FROM policies WHERE request_type = 'leave_request' AND is_active = 1 ORDER BY id DESC LIMIT 1"
            ).fetchone()
            if leave_pol:
                extra["leave_policy"] = {
                    "id": leave_pol["id"],
                    "name": leave_pol["name"],
                    "auto_approve_max_amount": leave_pol["auto_approve_max_amount"],
                    "require_attachment_above": leave_pol["require_attachment_above"],
                    "max_allowed_amount": leave_pol["max_allowed_amount"],
                    "hr_allow_auto_approval": bool(leave_pol["hr_allow_auto_approval"]),
                }
        return jsonify({"role": role, "queue": queue, "flagged": flagged, "extra": extra})

    # admin
    storage_cfg = get_storage_config(db)
    admin_flagged_rows = db.execute(
        """
        SELECT r.id, r.title, r.request_type, r.amount, r.currency, r.status,
               r.ai_recommendation, r.ai_risk_score, r.anomaly_score, r.anomaly_reasons_json,
               r.ai_explanation, r.created_at, u.full_name AS requester_name, u.username AS requester_username
        FROM requests r
        JOIN users u ON u.id = r.requester_id
        WHERE r.is_anomaly = 1 OR r.status = 'flagged'
        ORDER BY r.id DESC LIMIT 20
        """
    ).fetchall()
    admin_flagged = []
    for r in admin_flagged_rows:
        item = dict(r)
        item["anomaly_reasons"] = json.loads(item.pop("anomaly_reasons_json", "[]") or "[]")
        admin_flagged.append(item)

    return jsonify({
        "role": "admin",
        "flagged": admin_flagged,
        "system": {
            "database": "SQLite (WAL Mode)",
            "storage_backend": storage_cfg["backend"],
            "ai_cached_samples": ai_engine._last_trained_count,
            "ai_trained": ai_engine.is_trained,
        },
    })


@analytics_bp.route("/ai/retrain", methods=["POST"])
@require_roles("admin")
def retrain_ai_models():
    res = ai_engine.train_from_db(get_db(), force=True)
    return jsonify(res)
