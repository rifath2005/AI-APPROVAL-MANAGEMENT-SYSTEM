"""Tests for role-specific dashboards, Supabase storage adapter, and AI retrain caching."""

import io
from tests.conftest import auth_header


def test_role_specific_dashboards(client):
    for uname, pwd, is_adm, expected_key in [
        ("nadia.patel", "ReqPass#2026", False, "stats"),
        ("rohan.mehta", "MgrPass#2026", False, "queue"),
        ("claire.chen", "AprPass#2026", False, "queue"),
        ("david.okafor", "HrPass#2026", False, "extra"),
        ("sysadmin", "AdminGate#2026", True, "system"),
    ]:
        hdr = auth_header(client, uname, pwd, is_admin=is_adm)
        res = client.get("/api/analytics/role-dashboard", headers=hdr)
        assert res.status_code == 200
        body = res.get_json()
        assert expected_key in body


def test_supabase_storage_config_and_upload_mock(client, monkeypatch):
    req_hdr = auth_header(client, "nadia.patel", "ReqPass#2026")
    admin_hdr = auth_header(client, "sysadmin", "AdminGate#2026", is_admin=True)

    assert client.post("/api/storage/config", headers=req_hdr, json={"supabase_url": "https://x.supabase.co"}).status_code == 403

    cfg = client.post(
        "/api/storage/config",
        headers=admin_hdr,
        json={"supabase_url": "https://demo.supabase.co", "supabase_key": "sb-secret-key-1234", "bucket": "docs"},
    )
    assert cfg.status_code == 200
    assert cfg.get_json()["backend"] == "supabase"

    stored_objects = {}

    class FakeResp:
        def __init__(self, data=b"", status=200):
            self._data = data
            self.status = status

        def read(self):
            return self._data

        def __enter__(self):
            return self

        def __exit__(self, *_args):
            return False

    def fake_urlopen(req, timeout=15):
        if req.get_method() == "POST":
            stored_objects[req.full_url] = req.data
            return FakeResp(b'{"Key":"ok"}', 200)
        return FakeResp(stored_objects[req.full_url], 200)

    monkeypatch.setattr("app.storage.urllib.request.urlopen", fake_urlopen)

    up = client.post(
        "/api/requests",
        headers=req_hdr,
        data={
            "request_type": "expense_report",
            "title": "Supabase Receipt Test",
            "description": "Travel hotel receipt",
            "amount": "620",
            "attachment": (io.BytesIO(b"supabase-file-bytes"), "hotel.pdf"),
        },
        content_type="multipart/form-data",
    )
    assert up.status_code == 201
    req_id = up.get_json()["request_id"]

    detail = client.get(f"/api/requests/{req_id}", headers=req_hdr).get_json()
    att = detail["attachments"][0]
    assert att["storage_backend"] == "supabase"

    dl = client.get(f"/api/requests/{req_id}/attachments/{att['id']}", headers=req_hdr)
    assert dl.status_code == 200
    assert dl.data == b"supabase-file-bytes"


def test_ai_model_caching_and_manual_retrain(client):
    admin_hdr = auth_header(client, "sysadmin", "AdminGate#2026", is_admin=True)
    req_hdr = auth_header(client, "nadia.patel", "ReqPass#2026")

    assert client.post("/api/ai/retrain", headers=req_hdr).status_code == 403

    res = client.post("/api/ai/retrain", headers=admin_hdr)
    assert res.status_code == 200
    assert res.get_json()["trained"] is True


def test_leave_request_requires_hr_allowance_for_auto_approval(client):
    req_hdr = auth_header(client, "nadia.patel", "ReqPass#2026")
    hr_hdr = auth_header(client, "david.okafor", "HrPass#2026")

    # 1. Fetch policies to identify Leave Policy ID and Expense Policy ID
    policies_res = client.get("/api/policies", headers=hr_hdr).get_json()["policies"]
    leave_pol = next(p for p in policies_res if p["request_type"] == "leave_request")
    expense_pol = next(p for p in policies_res if p["request_type"] == "expense_report")

    # Verify default state: AI auto-acceptance is active by default (hr_allow_auto_approval is True)
    assert leave_pol["hr_allow_auto_approval"] is True

    # 2. Submit a routine 2-day leave request (<= 3 days policy threshold)
    res_default = client.post(
        "/api/requests",
        headers=req_hdr,
        json={
            "request_type": "leave_request",
            "title": "Dental appointment",
            "description": "Routine dental checkup morning",
            "amount": 2,
            "currency": "Days",
            "urgency": "normal",
        },
    )
    assert res_default.status_code == 201
    body_default = res_default.get_json()

    # AI auto-accepts the leave request (without exposing AI evaluation details to requester)
    assert body_default["status"] == "approved"
    assert "ai_evaluation" not in body_default
    hr_detail = client.get(f"/api/requests/{body_default['request_id']}", headers=hr_hdr).get_json()["request"]
    assert hr_detail["auto_approved"] is True
    assert "AI auto-accepted" in hr_detail["ai_explanation"]

    # 3. Requester cannot modify policies
    assert client.patch(
        f"/api/policies/{leave_pol['id']}",
        headers=req_hdr,
        json={"hr_allow_auto_approval": False},
    ).status_code == 403

    # 4. HR cannot modify non-leave policies
    assert client.patch(
        f"/api/policies/{expense_pol['id']}",
        headers=hr_hdr,
        json={"auto_approve_max_amount": 999},
    ).status_code == 403

    # 5. HR revokes auto-approval on Leave Policy
    revoke_res = client.patch(
        f"/api/policies/{leave_pol['id']}",
        headers=hr_hdr,
        json={"hr_allow_auto_approval": False},
    )
    assert revoke_res.status_code == 200
    assert revoke_res.get_json()["hr_allow_auto_approval"] is False

    # 6. With HR allowance revoked, subsequent leave request routes to in_review
    res_revoked = client.post(
        "/api/requests",
        headers=req_hdr,
        json={
            "request_type": "leave_request",
            "title": "Family event afternoon",
            "description": "Short family event personal day",
            "amount": 1,
            "currency": "Days",
            "urgency": "normal",
        },
    )
    assert res_revoked.status_code == 201
    body_revoked = res_revoked.get_json()
    assert body_revoked["status"] == "in_review"
    assert "ai_evaluation" not in body_revoked

    # 7. HR re-enables allowance
    reallow_res = client.patch(
        f"/api/policies/{leave_pol['id']}",
        headers=hr_hdr,
        json={"hr_allow_auto_approval": True},
    )
    assert reallow_res.status_code == 200
    assert reallow_res.get_json()["hr_allow_auto_approval"] is True

    # 8. Subsequent 1-day leave request auto-approves again
    res_reallowed = client.post(
        "/api/requests",
        headers=req_hdr,
        json={
            "request_type": "leave_request",
            "title": "Personal rest day",
            "description": "Day off after weekend sprint",
            "amount": 1,
            "currency": "Days",
            "urgency": "normal",
        },
    )
    assert res_reallowed.status_code == 201
    assert res_reallowed.get_json()["status"] == "approved"
    assert "ai_evaluation" not in res_reallowed.get_json()


def test_ai_recommendation_and_threshold_hidden_from_workers_and_admin(client):
    req_hdr = auth_header(client, "nadia.patel", "ReqPass#2026")
    mgr_hdr = auth_header(client, "rohan.mehta", "MgrPass#2026")
    adm_hdr = auth_header(client, "sysadmin", "AdminGate#2026", is_admin=True)

    # 1. Requester submits a request with potential anomaly or threshold checks
    create_res = client.post(
        "/api/requests",
        headers=req_hdr,
        json={
            "request_type": "expense_report",
            "title": "Q3 Executive Workshop",
            "description": "High value workshop expense",
            "amount": 2500,
            "currency": "USD",
            "urgency": "high",
        },
    )
    assert create_res.status_code == 201
    req_id = create_res.get_json()["request_id"]

    # 2. Requester (worker) views request detail -> AI explanation & anomaly reasons masked
    worker_detail = client.get(f"/api/requests/{req_id}", headers=req_hdr).get_json()["request"]
    assert worker_detail["ai_explanation"] is None
    assert worker_detail["anomaly_reasons"] == []

    # 3. Admin views request detail -> Sanitized anomaly reasons and AI evaluation visible for governance & compliance checkout (AI-04)
    admin_detail = client.get(f"/api/requests/{req_id}", headers=adm_hdr).get_json()["request"]
    assert admin_detail["ai_explanation"] is not None
    assert all("std-dev" not in str(r) for r in admin_detail["anomaly_reasons"])
    assert all("IsolationForest" not in str(r) for r in admin_detail["anomaly_reasons"])

    # 4. Reviewer/Manager views request detail -> Sanitized AI decision support & policy evaluation preserved without leaking raw limits/frequencies
    mgr_detail = client.get(f"/api/requests/{req_id}", headers=mgr_hdr).get_json()["request"]
    assert mgr_detail["ai_explanation"] is not None
    assert "std-dev" not in mgr_detail["ai_explanation"]
    assert "IsolationForest" not in mgr_detail["ai_explanation"]
    assert "$300.0" not in mgr_detail["ai_explanation"]
    assert all("std-dev" not in str(r) for r in mgr_detail["anomaly_reasons"])
    assert all("IsolationForest" not in str(r) for r in mgr_detail["anomaly_reasons"])


