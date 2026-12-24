"""Workflow definitions, policy/rule management, notifications, and reminder sweep routes."""

import json
from flask import Blueprint, g, jsonify, request

from .ai_engine import analyze_workflows_and_rules
from .db import append_audit_log, get_db, utcnow_iso
from .security import require_auth, require_roles
from .workflow_engine import run_reminder_sweep

workflows_bp = Blueprint("workflows", __name__, url_prefix="/api")


@workflows_bp.route("/workflows", methods=["GET"])
@require_auth
def list_workflows():
    rows = get_db().execute("SELECT * FROM workflows ORDER BY id ASC").fetchall()
    result = []
    for r in rows:
        d = dict(r)
        d["stages"] = json.loads(d.pop("stages_json"))
        d["is_active"] = bool(d["is_active"])
        result.append(d)
    return jsonify({"workflows": result})


@workflows_bp.route("/workflows", methods=["POST"])
@require_roles("admin")
def create_workflow():
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    request_type = (data.get("request_type") or "").strip()
    execution_mode = (data.get("execution_mode") or "sequential").strip().lower()
    stages = data.get("stages") or []
    min_amount = float(data.get("min_amount", 0))
    max_amount = float(data.get("max_amount", 1000000))
    sla_hours = int(data.get("sla_hours", 48))

    if not name or not request_type or not stages:
        return jsonify({"error": "name, request_type, and non-empty stages are required"}), 400
    if execution_mode not in ("sequential", "parallel"):
        return jsonify({"error": "execution_mode must be 'sequential' or 'parallel'"}), 400

    db = get_db()
    if db.execute("SELECT id FROM workflows WHERE name = ?", (name,)).fetchone():
        return jsonify({"error": "Workflow with this name already exists"}), 409

    now = utcnow_iso()
    cur = db.execute(
        """
        INSERT INTO workflows (name, request_type, execution_mode, min_amount, max_amount, stages_json, sla_hours, is_active, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)
        """,
        (name, request_type, execution_mode, min_amount, max_amount, json.dumps(stages), sla_hours, now),
    )
    wf_id = cur.lastrowid
    append_audit_log(
        db, g.current_user["id"], g.current_user["username"], "WORKFLOW_CREATED", "workflow", wf_id,
        {"name": name, "request_type": request_type, "execution_mode": execution_mode, "stages": stages}, now
    )
    db.commit()
    return jsonify({"id": wf_id, "name": name, "execution_mode": execution_mode}), 201


@workflows_bp.route("/workflows/<int:workflow_id>", methods=["PATCH"])
@require_roles("admin")
def update_workflow(workflow_id: int):
    data = request.get_json(silent=True) or {}
    db = get_db()
    row = db.execute("SELECT * FROM workflows WHERE id = ?", (workflow_id,)).fetchone()
    if not row:
        return jsonify({"error": "Workflow not found"}), 404

    execution_mode = data.get("execution_mode", row["execution_mode"])
    if execution_mode not in ("sequential", "parallel"):
        return jsonify({"error": "execution_mode must be 'sequential' or 'parallel'"}), 400

    stages_json = json.dumps(data["stages"]) if "stages" in data else row["stages_json"]
    is_active = 1 if data.get("is_active", row["is_active"]) else 0
    sla_hours = int(data.get("sla_hours", row["sla_hours"]))

    db.execute(
        "UPDATE workflows SET execution_mode = ?, stages_json = ?, is_active = ?, sla_hours = ? WHERE id = ?",
        (execution_mode, stages_json, is_active, sla_hours, workflow_id),
    )
    append_audit_log(
        db, g.current_user["id"], g.current_user["username"], "WORKFLOW_UPDATED", "workflow", workflow_id,
        {"execution_mode": execution_mode, "is_active": is_active, "sla_hours": sla_hours}
    )
    db.commit()
    return jsonify({"id": workflow_id, "execution_mode": execution_mode, "is_active": bool(is_active)})


ROUTING_HANDLER_CONFIGS = {
    "leave_request": {
        "both_sequential": {
            "name": "Standard Leave (Manager & HR)",
            "execution_mode": "sequential",
            "stages": [
                {"name": "Manager Sign-Off", "role": "manager", "sla_hours": 24},
                {"name": "HR Verification", "role": "hr", "sla_hours": 24},
            ],
            "label": "Both Manager & HR (2-Step Chain)",
            "badge": "Standard 2-Step",
            "summary": "Sequential approval: Direct team manager signs off first, then HR conducts final verification.",
            "flow_diagram": ["Requester", "Manager Sign-Off", "HR Verification", "Approved"],
        },
        "hr_only": {
            "name": "Leave Direct (HR Only)",
            "execution_mode": "sequential",
            "stages": [
                {"name": "HR Direct Approval", "role": "hr", "sla_hours": 24},
            ],
            "label": "HR Direct Only (No Manager Required)",
            "badge": "HR Fast-Track",
            "summary": "Leave requests are handled exclusively by HR. Requester receives permission directly from HR without manager approval.",
            "flow_diagram": ["Requester", "HR Direct Approval", "Approved"],
        },
        "manager_only": {
            "name": "Leave Direct (Manager Only)",
            "execution_mode": "sequential",
            "stages": [
                {"name": "Manager Approval", "role": "manager", "sla_hours": 24},
            ],
            "label": "Manager Only (Single-Step)",
            "badge": "Manager Direct",
            "summary": "Direct team manager has sole authority to approve leave requests without HR sign-off.",
            "flow_diagram": ["Requester", "Manager Approval", "Approved"],
        },
        "both_parallel": {
            "name": "Leave Review (Manager & HR Parallel)",
            "execution_mode": "parallel",
            "stages": [
                {"name": "Manager Review", "role": "manager", "sla_hours": 24},
                {"name": "HR Verification", "role": "hr", "sla_hours": 24},
            ],
            "label": "Manager & HR (Parallel Review)",
            "badge": "Parallel",
            "summary": "Simultaneous approval: Both Manager and HR receive approval tasks concurrently.",
            "flow_diagram": ["Requester", "Manager & HR (Concurrent)", "Approved"],
        },
    },
    "expense_report": {
        "manager_and_finance": {
            "name": "Standard Expense (Manager & Finance)",
            "execution_mode": "sequential",
            "stages": [
                {"name": "Manager Review", "role": "manager", "sla_hours": 24},
                {"name": "Finance Verification", "role": "approver", "sla_hours": 48},
            ],
            "label": "Manager & Finance (2-Step Chain)",
            "badge": "Standard 2-Step",
            "summary": "Team manager reviews expense authenticity, then Finance officer disburses.",
            "flow_diagram": ["Requester", "Manager Review", "Finance Verification", "Approved"],
        },
        "finance_only": {
            "name": "Expense Direct (Finance Only)",
            "execution_mode": "sequential",
            "stages": [
                {"name": "Finance Verification", "role": "approver", "sla_hours": 48},
            ],
            "label": "Finance Approver Only",
            "badge": "Finance Direct",
            "summary": "Direct reimbursement verification by Finance department without manager step.",
            "flow_diagram": ["Requester", "Finance Verification", "Approved"],
        },
        "manager_only": {
            "name": "Expense Direct (Manager Only)",
            "execution_mode": "sequential",
            "stages": [
                {"name": "Manager Review", "role": "manager", "sla_hours": 24},
            ],
            "label": "Manager Only",
            "badge": "Manager Direct",
            "summary": "Team manager approves expenses directly within departmental budget.",
            "flow_diagram": ["Requester", "Manager Review", "Approved"],
        },
    },
    "purchase_order": {
        "both_parallel": {
            "name": "Purchase Order (Parallel)",
            "execution_mode": "parallel",
            "stages": [
                {"name": "Department Manager Review", "role": "manager", "sla_hours": 24},
                {"name": "Finance Approver Review", "role": "approver", "sla_hours": 36},
            ],
            "label": "Department Manager & Finance (Parallel)",
            "badge": "Parallel",
            "summary": "Department manager and Finance verify vendor terms concurrently.",
            "flow_diagram": ["Requester", "Manager & Finance (Concurrent)", "Approved"],
        },
        "finance_only": {
            "name": "Purchase Order (Finance Only)",
            "execution_mode": "sequential",
            "stages": [
                {"name": "Finance Approver Review", "role": "approver", "sla_hours": 36},
            ],
            "label": "Finance Approver Only",
            "badge": "Finance Direct",
            "summary": "Centralized procurement handled exclusively by Finance officers.",
            "flow_diagram": ["Requester", "Finance Approver Review", "Approved"],
        },
        "both_sequential": {
            "name": "Purchase Order (Sequential)",
            "execution_mode": "sequential",
            "stages": [
                {"name": "Department Manager Review", "role": "manager", "sla_hours": 24},
                {"name": "Finance Approver Review", "role": "approver", "sla_hours": 36},
            ],
            "label": "Manager -> Finance (Sequential)",
            "badge": "Sequential",
            "summary": "Manager signs off purchase justification before Finance approval.",
            "flow_diagram": ["Requester", "Manager Review", "Finance Approver", "Approved"],
        },
    },
}


def detect_handler_mode(request_type: str, stages: list[dict], execution_mode: str) -> str:
    roles = [s.get("role") for s in stages]
    if request_type == "leave_request":
        if len(roles) == 1 and roles[0] == "hr":
            return "hr_only"
        if len(roles) == 1 and roles[0] == "manager":
            return "manager_only"
        if execution_mode == "parallel":
            return "both_parallel"
        return "both_sequential"
    elif request_type == "expense_report":
        if len(roles) == 1 and roles[0] == "approver":
            return "finance_only"
        if len(roles) == 1 and roles[0] == "manager":
            return "manager_only"
        return "manager_and_finance"
    elif request_type == "purchase_order":
        if len(roles) == 1 and roles[0] == "approver":
            return "finance_only"
        if execution_mode == "sequential":
            return "both_sequential"
        return "both_parallel"
    return "custom"


@workflows_bp.route("/workflows/routing-handlers", methods=["GET"])
@require_auth
def get_routing_handlers():
    """Retrieve current routing handler setups and available presets for all request types."""
    db = get_db()
    result = {}
    for rtype, configs in ROUTING_HANDLER_CONFIGS.items():
        row = db.execute(
            "SELECT * FROM workflows WHERE request_type = ? AND is_active = 1 ORDER BY id ASC LIMIT 1",
            (rtype,),
        ).fetchone()
        current_mode = "both_sequential" if rtype == "leave_request" else ("manager_and_finance" if rtype == "expense_report" else "both_parallel")
        workflow_id = None
        if row:
            workflow_id = row["id"]
            stages = json.loads(row["stages_json"])
            exec_mode = row["execution_mode"]
            current_mode = detect_handler_mode(rtype, stages, exec_mode)

        options = []
        for key, opt in configs.items():
            options.append({
                "key": key,
                "label": opt["label"],
                "badge": opt.get("badge", ""),
                "summary": opt["summary"],
                "stages": opt["stages"],
                "execution_mode": opt["execution_mode"],
                "flow_diagram": opt.get("flow_diagram", []),
                "is_active": (key == current_mode),
            })

        current_opt = configs.get(current_mode, list(configs.values())[0])
        result[rtype] = {
            "request_type": rtype,
            "workflow_id": workflow_id,
            "current_mode": current_mode,
            "current_label": current_opt["label"],
            "current_summary": current_opt["summary"],
            "current_badge": current_opt.get("badge", ""),
            "options": options,
        }
    return jsonify({"routing_handlers": result})


@workflows_bp.route("/workflows/routing-handlers", methods=["POST"])
@require_roles("admin")
def set_routing_handler():
    """Set the approval handler configuration for a request type (e.g. HR Only vs Manager & HR)."""
    data = request.get_json(silent=True) or {}
    rtype = (data.get("request_type") or "").strip()
    mode = (data.get("handler_mode") or "").strip()

    if rtype not in ROUTING_HANDLER_CONFIGS:
        return jsonify({"error": f"Invalid request_type '{rtype}'. Expected: {list(ROUTING_HANDLER_CONFIGS.keys())}"}), 400

    type_configs = ROUTING_HANDLER_CONFIGS[rtype]
    if mode not in type_configs:
        return jsonify({"error": f"Invalid handler_mode '{mode}' for {rtype}. Expected: {list(type_configs.keys())}"}), 400

    cfg = type_configs[mode]
    db = get_db()
    now = utcnow_iso()

    # Find or update active workflow for this request type
    row = db.execute(
        "SELECT * FROM workflows WHERE request_type = ? AND is_active = 1 ORDER BY id ASC LIMIT 1",
        (rtype,),
    ).fetchone()

    if row:
        wf_id = row["id"]
        db.execute(
            """
            UPDATE workflows
            SET name = ?, execution_mode = ?, stages_json = ?
            WHERE id = ?
            """,
            (cfg["name"], cfg["execution_mode"], json.dumps(cfg["stages"]), wf_id),
        )
    else:
        cur = db.execute(
            """
            INSERT INTO workflows (name, request_type, execution_mode, min_amount, max_amount, stages_json, sla_hours, is_active, created_at)
            VALUES (?, ?, ?, 0, 1000000, ?, 48, 1, ?)
            """,
            (cfg["name"], rtype, cfg["execution_mode"], json.dumps(cfg["stages"]), now),
        )
        wf_id = cur.lastrowid

    audit_details = {
        "request_type": rtype,
        "handler_mode": mode,
        "workflow_name": cfg["name"],
        "execution_mode": cfg["execution_mode"],
        "stages": cfg["stages"],
    }
    append_audit_log(
        db, g.current_user["id"], g.current_user["username"], "ROUTING_HANDLER_CONFIGURED", "workflow", wf_id,
        audit_details, now
    )
    db.commit()

    msg = f"{rtype.replace('_', ' ').title()} approval routing updated to: {cfg['label']}."
    if rtype == "leave_request" and mode == "hr_only":
        msg = "Leave requests are now handled exclusively by HR. Requesters will get approval directly from HR without manager approval."

    return jsonify({
        "success": True,
        "workflow_id": wf_id,
        "request_type": rtype,
        "handler_mode": mode,
        "label": cfg["label"],
        "message": msg,
        "stages": cfg["stages"],
        "execution_mode": cfg["execution_mode"],
    })


@workflows_bp.route("/policies", methods=["GET"])
@require_auth
def list_policies():
    rows = get_db().execute("SELECT * FROM policies ORDER BY id ASC").fetchall()
    result = []
    for r in rows:
        d = dict(r)
        d["blocked_keywords"] = json.loads(d.pop("blocked_keywords_json"))
        d["dynamic_adjustment_enabled"] = bool(d["dynamic_adjustment_enabled"])
        d["hr_allow_auto_approval"] = bool(d.get("hr_allow_auto_approval", 0))
        d["is_active"] = bool(d["is_active"])
        result.append(d)
    return jsonify({"policies": result})


@workflows_bp.route("/policies/<int:policy_id>", methods=["PATCH"])
@require_roles("admin", "hr")
def update_policy(policy_id: int):
    data = request.get_json(silent=True) or {}
    db = get_db()
    row = db.execute("SELECT * FROM policies WHERE id = ?", (policy_id,)).fetchone()
    if not row:
        return jsonify({"error": "Policy not found"}), 404

    user = g.current_user
    if user["role"] == "hr" and row["request_type"] != "leave_request":
        return jsonify({"error": "HR role is only authorized to adjust Leave Request policies"}), 403

    auto_max = float(data.get("auto_approve_max_amount", row["auto_approve_max_amount"]))
    attach_above = float(data.get("require_attachment_above", row["require_attachment_above"]))
    max_allowed = float(data.get("max_allowed_amount", row["max_allowed_amount"]))
    blocked = json.dumps(data["blocked_keywords"]) if "blocked_keywords" in data else row["blocked_keywords_json"]
    dyn_enabled = 1 if data.get("dynamic_adjustment_enabled", row["dynamic_adjustment_enabled"]) else 0
    current_hr_allow = row["hr_allow_auto_approval"] if "hr_allow_auto_approval" in row.keys() else 0
    hr_allow = 1 if data.get("hr_allow_auto_approval", current_hr_allow) else 0
    now = utcnow_iso()

    db.execute(
        """
        UPDATE policies
        SET auto_approve_max_amount = ?, require_attachment_above = ?, max_allowed_amount = ?,
            blocked_keywords_json = ?, dynamic_adjustment_enabled = ?, hr_allow_auto_approval = ?, updated_at = ?
        WHERE id = ?
        """,
        (auto_max, attach_above, max_allowed, blocked, dyn_enabled, hr_allow, now, policy_id),
    )
    append_audit_log(
        db, g.current_user["id"], g.current_user["username"], "POLICY_UPDATED", "policy", policy_id,
        {"auto_approve_max_amount": auto_max, "max_allowed_amount": max_allowed, "hr_allow_auto_approval": hr_allow}, now
    )
    db.commit()
    return jsonify({
        "id": policy_id,
        "auto_approve_max_amount": auto_max,
        "max_allowed_amount": max_allowed,
        "hr_allow_auto_approval": bool(hr_allow),
    })


@workflows_bp.route("/policies/<int:policy_id>/apply-dynamic-rule", methods=["POST"])
@require_roles("admin")
def apply_dynamic_rule(policy_id: int):
    """Apply AI-recommended dynamic rule adjustment for a policy (AI-12)."""
    db = get_db()
    analysis = analyze_workflows_and_rules(db)
    proposal = next((p for p in analysis["dynamic_rule_proposals"] if p["policy_id"] == policy_id), None)
    if not proposal:
        return jsonify({"error": "No dynamic rule adjustment proposal currently applies to this policy"}), 404

    now = utcnow_iso()
    new_val = proposal["suggested_auto_approve_max"]
    db.execute(
        "UPDATE policies SET auto_approve_max_amount = ?, updated_at = ? WHERE id = ?",
        (new_val, now, policy_id),
    )
    append_audit_log(
        db, g.current_user["id"], g.current_user["username"], "DYNAMIC_RULE_APPLIED", "policy", policy_id,
        proposal, now
    )
    db.commit()
    return jsonify({"applied": True, "policy_id": policy_id, "new_auto_approve_max_amount": new_val, "proposal": proposal})


@workflows_bp.route("/notifications", methods=["GET"])
@require_auth
def list_notifications():
    rows = get_db().execute(
        """
        SELECT * FROM notifications
        WHERE user_id = ?
        ORDER BY id DESC LIMIT 50
        """,
        (g.current_user["id"],),
    ).fetchall()
    return jsonify({"notifications": [dict(r) for r in rows]})


@workflows_bp.route("/notifications/<int:notif_id>/read", methods=["POST"])
@require_auth
def mark_notification_read(notif_id: int):
    db = get_db()
    db.execute(
        "UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?",
        (notif_id, g.current_user["id"]),
    )
    db.commit()
    return jsonify({"ok": True})


@workflows_bp.route("/notifications/sweep", methods=["POST"])
@require_roles("admin", "manager", "approver", "hr")
def trigger_reminder_sweep():
    result = run_reminder_sweep(get_db())
    return jsonify(result)


@workflows_bp.route("/notifications/read-all", methods=["POST"])
@require_auth
def mark_all_notifications_read():
    db = get_db()
    db.execute("UPDATE notifications SET is_read = 1 WHERE user_id = ?", (g.current_user["id"],))
    db.commit()
    return jsonify({"ok": True})


@workflows_bp.route("/notifications/emails", methods=["GET"])
@require_auth
def list_email_dispatches():
    """List simulated dispatched emails (filtered to user or all for admin)."""
    db = get_db()
    user = g.current_user
    if user["role"] == "admin":
        rows = db.execute("SELECT * FROM email_dispatches ORDER BY id DESC LIMIT 50").fetchall()
    else:
        rows = db.execute(
            "SELECT * FROM email_dispatches WHERE recipient_email = ? ORDER BY id DESC LIMIT 50",
            (user["email"],),
        ).fetchall()
    return jsonify({"emails": [dict(r) for r in rows]})


@workflows_bp.route("/workflows/escalate", methods=["POST"])
@require_roles("admin", "manager")
def trigger_sla_escalation():
    """Explicitly scan and escalate overdue approval requests."""
    from .workflow_engine import run_sla_escalation
    result = run_sla_escalation(get_db())
    return jsonify(result)


# --- Approval Delegation & Out of Office (OOO) Routes ---

@workflows_bp.route("/delegations", methods=["GET"])
@require_auth
def list_delegations():
    """List delegations for the current user (both as delegator and as delegate)."""
    db = get_db()
    user_id = g.current_user["id"]
    rows = db.execute(
        """
        SELECT d.*,
               u_from.full_name AS delegator_name, u_from.username AS delegator_username, u_from.role AS delegator_role,
               u_to.full_name AS delegate_name, u_to.username AS delegate_username, u_to.role AS delegate_role
        FROM delegations d
        JOIN users u_from ON u_from.id = d.user_id
        JOIN users u_to ON u_to.id = d.delegate_user_id
        WHERE d.user_id = ? OR d.delegate_user_id = ?
        ORDER BY d.id DESC
        """,
        (user_id, user_id),
    ).fetchall()
    return jsonify({"delegations": [dict(r) for r in rows]})


@workflows_bp.route("/delegations", methods=["POST"])
@require_roles("manager", "approver", "hr", "admin")
def create_delegation():
    """Set up an Out-of-Office approval delegation."""
    data = request.get_json(silent=True) or {}
    delegate_user_id = data.get("delegate_user_id")
    start_date = (data.get("start_date") or "").strip()
    end_date = (data.get("end_date") or "").strip()
    notes = (data.get("notes") or "").strip()

    if not delegate_user_id or not start_date or not end_date:
        return jsonify({"error": "delegate_user_id, start_date, and end_date are required"}), 400

    if int(delegate_user_id) == g.current_user["id"]:
        return jsonify({"error": "Cannot delegate approval authority to yourself"}), 400

    db = get_db()
    delegate_user = db.execute("SELECT id, full_name, role FROM users WHERE id = ? AND is_active = 1", (delegate_user_id,)).fetchone()
    if not delegate_user:
        return jsonify({"error": "Selected delegate user does not exist or is inactive"}), 404

    now = utcnow_iso()
    cur = db.execute(
        """
        INSERT INTO delegations (user_id, delegate_user_id, start_date, end_date, notes, is_active, created_at)
        VALUES (?, ?, ?, ?, ?, 1, ?)
        """,
        (g.current_user["id"], delegate_user_id, start_date, end_date, notes, now),
    )
    delegation_id = cur.lastrowid
    append_audit_log(
        db,
        g.current_user["id"],
        g.current_user["username"],
        "DELEGATION_CREATED",
        "delegation",
        delegation_id,
        {
            "delegate_user_id": delegate_user_id,
            "delegate_name": delegate_user["full_name"],
            "start_date": start_date,
            "end_date": end_date,
            "notes": notes,
        },
        now,
    )
    db.commit()
    return jsonify({"id": delegation_id, "message": "Approval delegation saved successfully"}), 201


@workflows_bp.route("/delegations/<int:delegation_id>", methods=["DELETE"])
@require_auth
def revoke_delegation(delegation_id: int):
    """Revoke or deactivate an active delegation."""
    db = get_db()
    del_row = db.execute("SELECT * FROM delegations WHERE id = ?", (delegation_id,)).fetchone()
    if not del_row:
        return jsonify({"error": "Delegation not found"}), 404
    if del_row["user_id"] != g.current_user["id"] and g.current_user["role"] != "admin":
        return jsonify({"error": "Access denied"}), 403

    db.execute("UPDATE delegations SET is_active = 0 WHERE id = ?", (delegation_id,))
    append_audit_log(
        db,
        g.current_user["id"],
        g.current_user["username"],
        "DELEGATION_REVOKED",
        "delegation",
        delegation_id,
        {},
    )
    db.commit()
    return jsonify({"message": "Delegation revoked successfully"})


@workflows_bp.route("/delegations/colleagues", methods=["GET"])
@require_auth
def list_potential_delegates():
    """List colleagues who can act as approval delegates."""
    db = get_db()
    rows = db.execute(
        "SELECT id, username, full_name, role, department FROM users WHERE id != ? AND is_active = 1 ORDER BY full_name ASC",
        (g.current_user["id"],),
    ).fetchall()
    return jsonify({"colleagues": [dict(r) for r in rows]})
