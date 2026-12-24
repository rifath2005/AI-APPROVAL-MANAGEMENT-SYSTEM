"""Tests ensuring AI risk, confidence, recommendation, and anomaly internals are hidden from requester and finance (approver) roles."""

from tests.conftest import auth_header

FORBIDDEN_CHAT_FRAGMENTS = (
    "ai recommends",
    "approval likelihood",
    "risk score",
    "policy checks:",
    "anomaly alerts:",
    "low risk",
    "ai auto-accepted",
)


def _assert_ai_fields_redacted(req_obj: dict):
    assert req_obj.get("ai_risk_score") is None
    assert req_obj.get("ai_confidence") is None
    assert req_obj.get("ai_recommendation") is None
    assert req_obj.get("ai_explanation") is None
    assert req_obj.get("anomaly_score") is None
    assert req_obj.get("anomaly_reasons") == []


def test_chat_submission_hides_ai_details_for_requester_and_finance(client):
    req_hdr = auth_header(client, "nadia.patel", "ReqPass#2026")
    fin_hdr = auth_header(client, "claire.chen", "AprPass#2026")
    mgr_hdr = auth_header(client, "rohan.mehta", "MgrPass#2026")

    for hdr in (req_hdr, fin_hdr):
        res = client.post(
            "/api/chat",
            headers=hdr,
            json={"message": "Submit expense report for $1500 for client dinner"},
        )
        assert res.status_code == 201
        body = res.get_json()
        reply_lower = body["reply"].lower()
        assert body["reply"].startswith(f"Created Request #{body['data']['request_id']}")
        assert "Status:" in body["reply"]
        for fragment in FORBIDDEN_CHAT_FRAGMENTS:
            assert fragment not in reply_lower, f"Unexpected '{fragment}' in reply: {body['reply']}"
        assert "ai_evaluation" not in body["data"]

    # Manager (non-restricted role) still receives AI evaluation in chat
    mgr_res = client.post(
        "/api/chat",
        headers=mgr_hdr,
        json={"message": "Submit expense report for $1500 for client dinner"},
    )
    assert mgr_res.status_code == 201
    mgr_body = mgr_res.get_json()
    assert "ai_evaluation" in mgr_body["data"]
    assert mgr_body["data"]["ai_evaluation"]["risk_score"] is not None


def test_request_crud_and_draft_submit_hide_ai_details_for_requester_and_finance(client):
    req_hdr = auth_header(client, "nadia.patel", "ReqPass#2026")
    fin_hdr = auth_header(client, "claire.chen", "AprPass#2026")
    mgr_hdr = auth_header(client, "rohan.mehta", "MgrPass#2026")
    admin_hdr = auth_header(client, "sysadmin", "AdminGate#2026", is_admin=True)

    # 1. Requester creates a flagged high-value expense
    create_res = client.post(
        "/api/requests",
        headers=req_hdr,
        json={
            "request_type": "expense_report",
            "title": "Executive Summit Travel",
            "description": "High value travel expense without receipt",
            "amount": 1800,
            "currency": "USD",
            "urgency": "high",
        },
    )
    assert create_res.status_code == 201
    create_body = create_res.get_json()
    assert "ai_evaluation" not in create_body
    req_id = create_body["request_id"]

    # 2. Requester saves a draft and submits it
    draft_res = client.post(
        "/api/requests",
        headers=req_hdr,
        json={
            "request_type": "expense_report",
            "title": "Draft Expense",
            "description": "Draft equipment purchase",
            "amount": 1500,
            "currency": "USD",
            "is_draft": True,
        },
    )
    assert draft_res.status_code == 201
    draft_id = draft_res.get_json()["request_id"]
    sub_res = client.post(f"/api/requests/{draft_id}/submit-draft", headers=req_hdr)
    assert sub_res.status_code == 200
    assert "ai_evaluation" not in sub_res.get_json()

    # 3. Finance (approver) creates a request directly -> ai_evaluation omitted
    fin_create = client.post(
        "/api/requests",
        headers=fin_hdr,
        json={
            "request_type": "expense_report",
            "title": "Finance Audit Software",
            "description": "Annual license renewal",
            "amount": 1500,
            "currency": "USD",
        },
    )
    assert fin_create.status_code == 201
    assert "ai_evaluation" not in fin_create.get_json()

    # 4. GET /api/requests and GET /api/requests/<id> redact AI fields for requester and finance
    for hdr in (req_hdr, fin_hdr):
        detail = client.get(f"/api/requests/{req_id}", headers=hdr).get_json()["request"]
        _assert_ai_fields_redacted(detail)

        listing = client.get("/api/requests", headers=hdr).get_json()["requests"]
        assert len(listing) > 0
        for item in listing:
            _assert_ai_fields_redacted(item)

    # 5. Manager and Admin still see AI risk, confidence, recommendation, and explanation
    for hdr in (mgr_hdr, admin_hdr):
        detail = client.get(f"/api/requests/{req_id}", headers=hdr).get_json()["request"]
        assert detail["ai_risk_score"] is not None
        assert detail["ai_confidence"] is not None
        assert detail["ai_recommendation"] is not None
        assert detail["ai_explanation"] is not None


def test_analytics_and_csv_hide_ai_details_for_requester_and_finance(client):
    req_hdr = auth_header(client, "nadia.patel", "ReqPass#2026")
    fin_hdr = auth_header(client, "claire.chen", "AprPass#2026")
    mgr_hdr = auth_header(client, "rohan.mehta", "MgrPass#2026")

    # Create a flagged expense and an in_review expense routed to finance
    client.post(
        "/api/requests",
        headers=req_hdr,
        json={
            "request_type": "expense_report",
            "title": "Unusual Vendor Payment",
            "description": "Urgent casino lounge expense",
            "amount": 9500,
            "currency": "USD",
            "urgency": "high",
        },
    )
    po_res = client.post(
        "/api/requests",
        headers=req_hdr,
        json={
            "request_type": "purchase_order",
            "title": "Office Printers",
            "description": "Two office printers for finance floor",
            "amount": 900,
            "currency": "USD",
        },
    )
    po_id = po_res.get_json()["request_id"]

    # Requester role-dashboard & dashboard
    req_rd = client.get("/api/analytics/role-dashboard", headers=req_hdr).get_json()
    for item in req_rd["items"]:
        assert "ai_risk_score" not in item
    req_dash = client.get("/api/analytics/dashboard", headers=req_hdr).get_json()
    assert req_dash["risk_breakdown"] is None

    # Finance (approver) role-dashboard, dashboard, and CSV export
    fin_rd = client.get("/api/analytics/role-dashboard", headers=fin_hdr).get_json()
    for q in fin_rd["queue"]:
        assert q["ai_risk_score"] is None
        assert q["ai_recommendation"] is None
    for f in fin_rd["flagged"]:
        _assert_ai_fields_redacted(f)

    fin_dash = client.get("/api/analytics/dashboard", headers=fin_hdr).get_json()
    assert fin_dash["risk_breakdown"] is None

    fin_csv = client.get("/api/analytics/export.csv", headers=fin_hdr)
    assert fin_csv.status_code == 200
    csv_header = fin_csv.get_data(as_text=True).splitlines()[0]
    assert "AI Recommendation" not in csv_header
    assert "AI Risk Score" not in csv_header
    assert "Anomaly Flag" not in csv_header

    # Manager still sees AI columns in CSV and role-dashboard
    mgr_csv = client.get("/api/analytics/export.csv", headers=mgr_hdr)
    assert mgr_csv.status_code == 200
    mgr_header = mgr_csv.get_data(as_text=True).splitlines()[0]
    assert "AI Recommendation" in mgr_header
    assert "AI Risk Score" in mgr_header

    # Finance approver can still execute approval decisions normally
    dec = client.post(
        f"/api/requests/{po_id}/decision",
        headers=fin_hdr,
        json={"decision": "approved", "comment": "Approved by finance"},
    )
    assert dec.status_code == 200
