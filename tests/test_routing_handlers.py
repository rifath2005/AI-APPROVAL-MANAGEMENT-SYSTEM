"""Tests for Admin Approval Handlers configuration and direct HR leave routing."""

from tests.conftest import auth_header


def test_get_routing_handlers(client):
    """Verify GET /api/workflows/routing-handlers returns presets and active state."""
    auth = auth_header(client, "sysadmin", "AdminGate#2026", is_admin=True)
    res = client.get("/api/workflows/routing-handlers", headers=auth)
    assert res.status_code == 200
    data = res.get_json()["routing_handlers"]
    assert "leave_request" in data
    assert "expense_report" in data
    assert "purchase_order" in data

    leave_data = data["leave_request"]
    option_keys = [o["key"] for o in leave_data["options"]]
    assert "both_sequential" in option_keys
    assert "hr_only" in option_keys
    assert "manager_only" in option_keys
    assert "both_parallel" in option_keys


def test_admin_switches_leave_to_hr_only_and_approves_without_manager(client):
    """Verify admin can set leave to HR Only, and requester gets approved by HR without manager."""
    admin_auth = auth_header(client, "sysadmin", "AdminGate#2026", is_admin=True)
    requester_auth = auth_header(client, "nadia.patel", "ReqPass#2026")
    hr_auth = auth_header(client, "david.okafor", "HrPass#2026")
    manager_auth = auth_header(client, "rohan.mehta", "MgrPass#2026")

    # 1. Admin switches leave routing handler to hr_only
    set_res = client.post(
        "/api/workflows/routing-handlers",
        headers=admin_auth,
        json={"request_type": "leave_request", "handler_mode": "hr_only"},
    )
    assert set_res.status_code == 200
    body = set_res.get_json()
    assert body["success"] is True
    assert body["handler_mode"] == "hr_only"
    assert len(body["stages"]) == 1
    assert body["stages"][0]["role"] == "hr"

    # 2. Requester submits a leave request for 6 days (above auto-approval limit)
    sub_res = client.post(
        "/api/requests",
        headers=requester_auth,
        json={
            "request_type": "leave_request",
            "title": "Medical Leave 6 Days",
            "description": "Medical procedure requiring 6 days of recovery",
            "amount": 6.0,
            "currency": "Days",
            "urgency": "normal",
        },
    )
    assert sub_res.status_code == 201
    req_id = sub_res.get_json()["request_id"]

    # 3. Verify request details: only 1 pending stage assigned to 'hr', NO manager stage
    detail_res = client.get(f"/api/requests/{req_id}", headers=requester_auth)
    assert detail_res.status_code == 200
    data = detail_res.get_json()
    assert data["request"]["status"] == "in_review"
    assert len(data["tasks"]) == 1
    assert data["tasks"][0]["assigned_role"] == "hr"
    assert data["tasks"][0]["status"] == "pending"

    # 4. Manager cannot approve it because it's not assigned to manager
    mgr_appr = client.post(
        f"/api/requests/{req_id}/decision",
        headers=manager_auth,
        json={"decision": "approved", "comment": "Manager trying to approve"},
    )
    assert mgr_appr.status_code == 403

    # 5. HR approves directly -> request immediately approved without manager
    hr_appr = client.post(
        f"/api/requests/{req_id}/decision",
        headers=hr_auth,
        json={"decision": "approved", "comment": "HR medical verification approved"},
    )
    assert hr_appr.status_code == 200
    assert hr_appr.get_json()["status"] == "approved"

    # 6. Verify final request status is approved
    final_res = client.get(f"/api/requests/{req_id}", headers=requester_auth)
    assert final_res.get_json()["request"]["status"] == "approved"


def test_admin_switches_leave_back_to_both_sequential(client):
    """Verify switching leave routing back to both_sequential restores 2-stage approval."""
    admin_auth = auth_header(client, "sysadmin", "AdminGate#2026", is_admin=True)
    requester_auth = auth_header(client, "nadia.patel", "ReqPass#2026")

    # Switch back to both_sequential
    set_res = client.post(
        "/api/workflows/routing-handlers",
        headers=admin_auth,
        json={"request_type": "leave_request", "handler_mode": "both_sequential"},
    )
    assert set_res.status_code == 200
    assert len(set_res.get_json()["stages"]) == 2

    # Submit leave request
    sub_res = client.post(
        "/api/requests",
        headers=requester_auth,
        json={
            "request_type": "leave_request",
            "title": "Annual Vacation 7 Days",
            "description": "Vacation trip requiring 7 days",
            "amount": 7.0,
            "currency": "Days",
        },
    )
    assert sub_res.status_code == 201
    req_id = sub_res.get_json()["request_id"]

    detail_res = client.get(f"/api/requests/{req_id}", headers=requester_auth)
    tasks = detail_res.get_json()["tasks"]
    assert len(tasks) == 2
    assert tasks[0]["assigned_role"] == "manager"
    assert tasks[0]["status"] == "pending"
    assert tasks[1]["assigned_role"] == "hr"
    assert tasks[1]["status"] == "waiting"


def test_non_admin_cannot_change_routing_handlers(client):
    """Verify RBAC: non-admin roles cannot change routing handlers."""
    requester_auth = auth_header(client, "nadia.patel", "ReqPass#2026")
    res = client.post(
        "/api/workflows/routing-handlers",
        headers=requester_auth,
        json={"request_type": "leave_request", "handler_mode": "hr_only"},
    )
    assert res.status_code == 403
