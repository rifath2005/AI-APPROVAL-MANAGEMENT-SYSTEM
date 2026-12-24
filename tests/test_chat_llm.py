"""Tests for project-tuned BYOK chat LLM routing, config RBAC, fallback, and fine-tuning dataset export."""

import json
from tests.conftest import auth_header


def test_chat_config_rbac_and_masking(client):
    req_hdr = auth_header(client, "nadia.patel", "ReqPass#2026")
    admin_hdr = auth_header(client, "sysadmin", "AdminGate#2026", is_admin=True)

    cfg = client.get("/api/chat/config", headers=req_hdr).get_json()
    assert cfg["configured"] is False
    assert cfg["provider"] == "local_nlp"

    assert client.post("/api/chat/config", headers=req_hdr, json={"api_key": "sk-test12345678"}).status_code == 403

    save = client.post("/api/chat/config", headers=admin_hdr, json={"api_key": "sk-proj-1234567890abcd", "provider": "auto"})
    assert save.status_code == 200
    body = save.get_json()
    assert body["configured"] is True
    assert body["provider"] == "openai"
    assert body["masked_key"] == "sk-p...abcd"

    clr = client.post("/api/chat/config", headers=admin_hdr, json={"api_key": ""}).get_json()
    assert clr["configured"] is False


def test_project_tuned_llm_mock_and_fallback(client, monkeypatch):
    req_hdr = auth_header(client, "nadia.patel", "ReqPass#2026")

    def fake_gemini(api_key, model, system_prompt, user_message):
        assert "Expense Policy" in system_prompt
        assert "Standard Expense Sequential" in system_prompt
        return json.dumps({"intent": "policy_qa", "reply": "Expense requests up to 250 USD auto-approve."})

    monkeypatch.setattr("app.chat_llm._call_gemini", fake_gemini)

    res = client.post(
        "/api/chat",
        headers={**req_hdr, "X-LLM-API-Key": "AIzaFakeGeminiKey12345"},
        json={"message": "What is our expense auto approval limit?"},
    )
    assert res.status_code == 200
    data = res.get_json()
    assert data["intent"] == "policy_qa"
    assert data["engine"].startswith("gemini:")
    assert "250" in data["reply"]

    def failing_gemini(*_args, **_kwargs):
        raise RuntimeError("Simulated API error")

    monkeypatch.setattr("app.chat_llm._call_gemini", failing_gemini)
    fb = client.post(
        "/api/chat",
        headers={**req_hdr, "X-LLM-API-Key": "AIzaFakeGeminiKey12345"},
        json={"message": "Submit expense report for $110 for team lunch"},
    )
    assert fb.status_code == 201
    assert fb.get_json()["engine"] == "local_nlp_fallback"


def test_finetune_dataset_export(client):
    req_hdr = auth_header(client, "nadia.patel", "ReqPass#2026")

    r_openai = client.get("/api/chat/finetune-dataset?format=openai", headers=req_hdr)
    assert r_openai.status_code == 200
    lines = [json.loads(line) for line in r_openai.data.decode().strip().splitlines()]
    assert len(lines) >= 10
    assert "messages" in lines[0]

    r_gemini = client.get("/api/chat/finetune-dataset?format=gemini", headers=req_hdr)
    assert r_gemini.status_code == 200
    g_lines = [json.loads(line) for line in r_gemini.data.decode().strip().splitlines()]
    assert "text_input" in g_lines[0] and "output" in g_lines[0]


def test_chat_rupees_and_multicurrency_auto_conversion(client):
    from app.ai_engine import extract_nlp_metadata

    # Unit checks for currency & amount extraction across formats
    assert extract_nlp_metadata("Submit expense report for 1500 rupees for team lunch")["currency"] == "INR"
    assert extract_nlp_metadata("Submit expense report for 1500 rupees for team lunch")["amount"] == 1500.0
    assert extract_nlp_metadata("2 laptops for 1500 rupees")["amount"] == 1500.0
    assert extract_nlp_metadata("2 laptops for 1500 rupees")["currency"] == "INR"
    assert extract_nlp_metadata("Reimburse ₹2,500 for cab")["currency"] == "INR"
    assert extract_nlp_metadata("Reimburse ₹2,500 for cab")["amount"] == 2500.0
    assert extract_nlp_metadata("Expense Rs 1200 for stationery")["currency"] == "INR"
    assert extract_nlp_metadata("Hotel booking 500 euros")["currency"] == "EUR"
    assert extract_nlp_metadata("Flight ticket £300")["currency"] == "GBP"
    assert extract_nlp_metadata("Tokyo taxi 10000 yen")["currency"] == "JPY"
    assert extract_nlp_metadata("Conference pass S$400")["currency"] == "SGD"
    assert extract_nlp_metadata("3 days sick leave")["currency"] == "Days"

    # End-to-end chat submission with 1500 rupees -> stored as INR & converted to $18.00 USD
    req_hdr = auth_header(client, "nadia.patel", "ReqPass#2026")
    chat_res = client.post(
        "/api/chat",
        headers=req_hdr,
        json={"message": "Submit expense report for 1500 rupees for team lunch"},
    )
    assert chat_res.status_code == 201
    body = chat_res.get_json()
    assert "1500 INR (~$18.00 USD)" in body["reply"]
    assert "1500 USD" not in body["reply"]
    assert body["data"]["amount"] == 1500.0
    assert body["data"]["currency"] == "INR"
    assert body["data"]["amount_usd"] == 18.0
    # 1500 INR ($18 USD) is under $100 auto-approval limit, so it auto-approves cleanly
    assert body["data"]["status"] == "approved"

    detail = client.get(f"/api/requests/{body['data']['request_id']}", headers=req_hdr).get_json()["request"]
    assert detail["amount"] == 1500.0
    assert detail["currency"] == "INR"
    assert detail["amount_usd"] == 18.0


def test_llm_currency_safety_net_preserves_rupees(client, monkeypatch):
    # Even if an external LLM mistakenly returns currency='USD' for '1500 rupees',
    # the backend safety net enforces 'INR' from the user's message.
    def fake_openai(*args, **kwargs):
        return json.dumps({
            "intent": "submit_request",
            "request_type": "expense_report",
            "title": "Team lunch",
            "description": "Team lunch 1500 rupees",
            "amount": 1500,
            "currency": "USD",
            "urgency": "normal",
            "reply": "Submitting expense",
        })

    monkeypatch.setattr("app.chat_llm._call_openai_compatible", fake_openai)
    req_hdr = auth_header(client, "nadia.patel", "ReqPass#2026")
    res = client.post(
        "/api/chat",
        headers={**req_hdr, "X-LLM-API-Key": "sk-test-fake", "X-LLM-Provider": "openai"},
        json={"message": "Submit expense report for 1500 rupees for team lunch"},
    )
    assert res.status_code == 201
    body = res.get_json()
    assert body["data"]["currency"] == "INR"
    assert body["data"]["amount_usd"] == 18.0
    assert "1500 INR (~$18.00 USD)" in body["reply"]
