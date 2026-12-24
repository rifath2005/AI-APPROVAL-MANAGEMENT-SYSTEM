"""Comprehensive end-to-end backend audit covering all 5 roles, all request types,
approval workflows, RBAC boundaries, AI visibility redaction, and SHA-256 audit integrity.
"""

import io
from tests.conftest import auth_header


def _all_headers(client):
    return {
        "requester": auth_header(client, "nadia.patel", "ReqPass#2026"),
        "manager": auth_header(client, "rohan.mehta", "MgrPass#2026"),
        "approver": auth_header(client, "claire.chen", "AprPass#2026"),
        "hr": auth_header(client, "david.okafor", "HrPass#2026"),
        "admin": auth_header(client, "sysadmin", "AdminGate#2026", is_admin=True),
    }


def test_e2e_all_request_types_and_approval_workflows(client):
    """Audit expense_report, leave_request, and purchase_order across auto, sequential, parallel, and flagged flows."""
    hdrs = _all_headers(client)

    # 1. Expense Report: Low-risk INR chat submission -> auto-approved ($18 USD < $100)
    inr_chat = client.post(
        "/api/chat",
        headers=hdrs["requester"],
        json={"message": "Submit expense report for 1500 rupees for team coffee"},
    )
    assert inr_chat.status_code == 201
    inr_body = inr_chat.get_json()
    assert inr_body["data"]["status"] == "approved"
    assert inr_body["data"]["currency"] == "INR"
    assert inr_body["data"]["amount_usd"] == 18.0
    assert "ai_evaluation" not in inr_body["data"]

    # 2. Expense Report: Mid-tier with receipt -> sequential (Manager -> Finance Approver)
    seq_res = client.post(
        "/api/requests",
        headers=hdrs["requester"],
        data={
            "request_type": "expense_report",
            "title": "Client Summit Travel",
            "description": "Flight and hotel for client summit",
            "amount": "650",
            "currency": "USD",
            "urgency": "normal",
            "attachment": (io.BytesIO(b"pdf-receipt"), "summit_receipt.pdf"),
        },
        content_type="multipart/form-data",
    )
    assert seq_res.status_code == 201
    seq_id = seq_res.get_json()["request_id"]
    assert seq_res.get_json()["status"] == "in_review"

    # Finance (approver) cannot jump ahead of Manager in sequential workflow
    early_fin = client.post(
        f"/api/requests/{seq_id}/decision",
        headers=hdrs["approver"],
        json={"decision": "approved", "comment": "Premature finance approval"},
    )
    assert early_fin.status_code == 403

    # Requester cannot approve their own request
    req_try = client.post(
        f"/api/requests/{seq_id}/decision",
        headers=hdrs["requester"],
        json={"decision": "approved", "comment": "Self-approve"},
    )
    assert req_try.status_code == 403

    # Manager approves Stage 1 -> still in_review awaiting Finance
    mgr_s1 = client.post(
        f"/api/requests/{seq_id}/decision",
        headers=hdrs["manager"],
        json={"decision": "approved", "comment": "Manager verified travel"},
    )
    assert mgr_s1.status_code == 200
    assert mgr_s1.get_json()["status"] == "in_review"

    # Finance Approver approves Stage 2 -> approved
    fin_s2 = client.post(
        f"/api/requests/{seq_id}/decision",
        headers=hdrs["approver"],
        json={"decision": "approved", "comment": "Finance cleared"},
    )
    assert fin_s2.status_code == 200
    assert fin_s2.get_json()["status"] == "approved"

    # 3. Leave Request: > 3 days -> sequential (Manager -> HR)
    leave_res = client.post(
        "/api/requests",
        headers=hdrs["requester"],
        json={
            "request_type": "leave_request",
            "title": "Annual Vacation",
            "description": "5 days family vacation",
            "amount": 5,
            "currency": "Days",
            "urgency": "normal",
        },
    )
    assert leave_res.status_code == 201
    leave_id = leave_res.get_json()["request_id"]
    assert leave_res.get_json()["status"] == "in_review"

    # Finance (approver) cannot approve a leave_request
    fin_leave_try = client.post(
        f"/api/requests/{leave_id}/decision",
        headers=hdrs["approver"],
        json={"decision": "approved", "comment": "Finance cannot approve leave"},
    )
    assert fin_leave_try.status_code == 403

    # Manager approves Stage 1 -> in_review, then HR approves Stage 2 -> approved
    mgr_leave = client.post(
        f"/api/requests/{leave_id}/decision",
        headers=hdrs["manager"],
        json={"decision": "approved", "comment": "Coverage arranged"},
    )
    assert mgr_leave.status_code == 200
    assert mgr_leave.get_json()["status"] == "in_review"
    hr_s2 = client.post(
        f"/api/requests/{leave_id}/decision",
        headers=hdrs["hr"],
        json={"decision": "approved", "comment": "Leave balance confirmed"},
    )
    assert hr_s2.status_code == 200
    assert hr_s2.get_json()["status"] == "approved"

    # 4. Purchase Order: Parallel (Manager + Finance Approver, any order)
    po_res = client.post(
        "/api/requests",
        headers=hdrs["requester"],
        json={
            "request_type": "purchase_order",
            "title": "Design Workstations",
            "description": "Two workstation monitors for product design",
            "amount": 900,
            "currency": "USD",
        },
    )
    assert po_res.status_code == 201
    po_id = po_res.get_json()["request_id"]

    # Finance approves first (parallel allows either order)
    po_fin = client.post(
        f"/api/requests/{po_id}/decision",
        headers=hdrs["approver"],
        json={"decision": "approved", "comment": "Budget verified"},
    )
    assert po_fin.status_code == 200
    assert po_fin.get_json()["status"] == "in_review"

    # Manager approves second -> fully approved
    po_mgr = client.post(
        f"/api/requests/{po_id}/decision",
        headers=hdrs["manager"],
        json={"decision": "approved", "comment": "Specs confirmed"},
    )
    assert po_mgr.status_code == 200
    assert po_mgr.get_json()["status"] == "approved"

    # 5. Purchase Order rejection with structured reason short-circuits remaining stages
    po_rej_res = client.post(
        "/api/requests",
        headers=hdrs["requester"],
        json={
            "request_type": "purchase_order",
            "title": "Unapproved Vendor Hardware",
            "description": "Hardware order from unverified vendor",
            "amount": 1100,
            "currency": "USD",
        },
    )
    po_rej_id = po_rej_res.get_json()["request_id"]
    rej = client.post(
        f"/api/requests/{po_rej_id}/decision",
        headers=hdrs["approver"],
        json={
            "decision": "rejected",
            "rejection_reason": "UNAPPROVED_VENDOR",
            "comment": "Must use preferred vendor list",
        },
    )
    assert rej.status_code == 200
    assert rej.get_json()["status"] == "rejected"

    # Cannot approve an already rejected request
    late_mgr = client.post(
        f"/api/requests/{po_rej_id}/decision",
        headers=hdrs["manager"],
        json={"decision": "approved", "comment": "Late approval"},
    )
    assert late_mgr.status_code in (400, 403, 409)


def test_e2e_role_rbac_and_ai_visibility_matrix(client):
    """Audit role-by-role permissions, isolation, admin override, and AI visibility constraints."""
    hdrs = _all_headers(client)

    # Create a flagged high-risk expense
    flagged_res = client.post(
        "/api/requests",
        headers=hdrs["requester"],
        json={
            "request_type": "expense_report",
            "title": "Casino VIP Lounge",
            "description": "Urgent casino lounge entertainment expense",
            "amount": 8500,
            "currency": "USD",
            "urgency": "high",
        },
    )
    assert flagged_res.status_code == 201
    flagged_id = flagged_res.get_json()["request_id"]
    assert flagged_res.get_json()["status"] == "flagged"

    # Requester & Finance (approver) must NOT see AI risk/confidence/explanation/anomaly details
    for restricted_role in ("requester", "approver"):
        detail = client.get(f"/api/requests/{flagged_id}", headers=hdrs[restricted_role]).get_json()["request"]
        assert detail["ai_risk_score"] is None
        assert detail["ai_confidence"] is None
        assert detail["ai_recommendation"] is None
        assert detail["ai_explanation"] is None
        assert detail["anomaly_reasons"] == []

    # Manager, HR (for leave/general detail), and Admin DO see sanitized AI decision support
    for privileged_role in ("manager", "hr", "admin"):
        detail = client.get(f"/api/requests/{flagged_id}", headers=hdrs[privileged_role]).get_json()["request"]
        assert detail["ai_risk_score"] is not None
        assert detail["ai_confidence"] is not None
        assert detail["ai_recommendation"] is not None
        assert detail["ai_explanation"] is not None

    # Non-admins cannot access admin-only endpoints
    for non_admin in ("requester", "manager", "approver", "hr"):
        assert client.get("/api/audit", headers=hdrs[non_admin]).status_code == 403
        assert client.get("/api/audit/verify", headers=hdrs[non_admin]).status_code == 403
        assert client.post("/api/ai/retrain", headers=hdrs[non_admin]).status_code == 403
        assert client.post(
            "/api/workflows/routing-handlers",
            headers=hdrs[non_admin],
            json={"request_type": "leave_request", "mode": "hr_only"},
        ).status_code == 403

    # Admin can execute executive override on the flagged request and verify audit chain
    adm_dec = client.post(
        f"/api/requests/{flagged_id}/decision",
        headers=hdrs["admin"],
        json={"decision": "rejected", "rejection_reason": "POLICY_VIOLATION", "comment": "Admin policy block"},
    )
    assert adm_dec.status_code == 200
    assert adm_dec.get_json()["status"] == "rejected"


def test_e2e_drafts_withdraw_bulk_delegation_escalation_and_audit_chain(client):
    """Audit draft lifecycle, withdrawal, bulk decisions, delegation, SLA escalation, and SHA-256 chain."""
    hdrs = _all_headers(client)

    # 1. Draft -> Edit -> Submit -> Withdraw
    d_res = client.post(
        "/api/requests",
        headers=hdrs["requester"],
        json={"request_type": "expense_report", "title": "Draft Trip", "description": "Initial", "amount": 200, "is_draft": True},
    )
    assert d_res.status_code == 201
    d_id = d_res.get_json()["request_id"]

    edit_res = client.put(
        f"/api/requests/{d_id}",
        headers=hdrs["requester"],
        json={"title": "Edited Conference Trip", "amount": 450, "currency": "USD"},
    )
    assert edit_res.status_code == 200

    sub_res = client.post(f"/api/requests/{d_id}/submit-draft", headers=hdrs["requester"])
    assert sub_res.status_code == 200
    assert sub_res.get_json()["status"] == "in_review"
    assert "ai_evaluation" not in sub_res.get_json()

    wd_res = client.post(f"/api/requests/{d_id}/withdraw", headers=hdrs["requester"])
    assert wd_res.status_code == 200
    assert wd_res.get_json()["status"] == "withdrawn"

    # Withdrawn request cannot be approved by Manager
    post_wd = client.post(
        f"/api/requests/{d_id}/decision",
        headers=hdrs["manager"],
        json={"decision": "approved", "comment": "Should fail"},
    )
    assert post_wd.status_code in (400, 403, 409)

    # 2. Bulk approval by Manager across two pending requests
    r1 = client.post(
        "/api/requests",
        headers=hdrs["requester"],
        json={"request_type": "expense_report", "title": "Bulk Item 1", "description": "Hotel stay", "amount": 400},
    ).get_json()["request_id"]
    r2 = client.post(
        "/api/requests",
        headers=hdrs["requester"],
        json={"request_type": "expense_report", "title": "Bulk Item 2", "description": "Flight ticket", "amount": 500},
    ).get_json()["request_id"]

    bulk = client.post(
        "/api/requests/bulk-decision",
        headers=hdrs["manager"],
        json={"request_ids": [r1, r2], "decision": "approved", "comment": "Batch manager sign-off"},
    )
    assert bulk.status_code == 200
    assert bulk.get_json()["processed_count"] == 2

    # 3. Chat approval by Finance Approver on r1 (Stage 2)
    chat_apr = client.post(
        "/api/chat",
        headers=hdrs["approver"],
        json={"message": f"Approve request #{r1} because receipt verified"},
    )
    assert chat_apr.status_code == 200
    assert chat_apr.get_json()["data"]["status"] == "approved"

    # 4. SLA Escalation + Audit Hash Chain Integrity
    esc = client.post("/api/workflows/escalate", headers=hdrs["admin"])
    assert esc.status_code == 200

    verify = client.get("/api/audit/verify", headers=hdrs["admin"])
    assert verify.status_code == 200
    v_body = verify.get_json()
    assert v_body["valid"] is True
    assert v_body["genesis_intact"] is True
    assert v_body["entries_verified"] > 0


def test_e2e_amount_validation_and_draft_currency_hardening(client):
    """Verify negative/non-numeric amounts return 400 and draft edits normalize currency."""
    hdr = auth_header(client, "nadia.patel", "ReqPass#2026")

    for bad_amount in (-100, "abc", "Infinity"):
        res = client.post(
            "/api/requests",
            headers=hdr,
            json={
                "request_type": "expense_report",
                "title": "Invalid Amount Test",
                "description": "Testing invalid amount",
                "amount": bad_amount,
            },
        )
        assert res.status_code == 400

    draft = client.post(
        "/api/requests",
        headers=hdr,
        json={"request_type": "expense_report", "title": "Draft Currency", "amount": 100, "is_draft": True},
    )
    draft_id = draft.get_json()["request_id"]

    assert client.put(f"/api/requests/{draft_id}", headers=hdr, json={"amount": -10}).status_code == 400
    assert client.put(
        f"/api/requests/{draft_id}",
        headers=hdr,
        json={"amount": 1500, "currency": "rupees"},
    ).status_code == 200

    detail = client.get(f"/api/requests/{draft_id}", headers=hdr).get_json()["request"]
    assert detail["currency"] == "INR"
    assert detail["amount_usd"] == 18.0
