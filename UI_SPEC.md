# APPROVAL MANAGEMENT SYSTEM (AMS)
## Complete UI Specification & Backend Contract (UI_SPEC.md)

---

### Table of Contents
1. [Project Summary](#1-project-summary)
2. [User Roles & Permissions Matrix](#2-user-roles--permissions-matrix)
3. [Data Models & Schema Reference](#3-data-models--schema-reference)
4. [Full API Contract Table (Every Route)](#4-full-api-contract-table-every-route)
5. [Pages & Screens Inventory](#5-pages--screens-inventory)
6. [Component Inventory with States](#6-component-inventory-with-states)
7. [Step-by-Step User Flows](#7-step-by-step-user-flows)
8. [Auth & State Architecture](#8-auth--state-architecture)
9. [UX Requirements](#9-ux-requirements)
10. [Design Tokens & Theme System](#10-design-tokens--theme-system)
11. [Architecture Clarifications & Backend Resolutions](#11-architecture-clarifications--backend-resolutions)

---

## 1. Project Summary

| Attribute | Specification |
| :--- | :--- |
| **System Name** | Approval Management System (AMS) |
| **Purpose** | Enterprise multi-tier approval workflow engine and governance portal for purchase orders, expense reports, and leave requests with automated policy validation, machine-learning anomaly detection, out-of-office delegations, and cryptographic audit logging. |
| **Target Users** | **Employees / Requesters**: Submit claims, track approvals, chat with AI assistant.<br>**Managers**: Tier-1 operational reviewers approving departmental expenses and leaves.<br>**Finance Approvers**: Tier-2 fiscal reviewers processing high-value purchase orders.<br>**HR Officers**: HR administrators managing staff leaves, PTO policies, and employee access requests.<br>**System Administrators**: IT administrators managing users, workflows, policies, integrations, and compliance audits. |
| **Core Goals** | 1. Zero-friction multi-step request submissions with inline document upload and natural language draft generation.<br>2. Policy-driven sequential/parallel routing with automated approval rules and SLA escalation.<br>3. Machine learning anomaly flagging (IsolationForest) on unusual expense claims.<br>4. Cryptographically verifiable, tamper-evident audit trail with SHA-256 hash chains.<br>5. Strict role separation with dedicated Administrative vs Standard login gateways. |
| **Backend Stack** | Python 3.12, Flask, SQLite with WAL mode (`PRAGMA journal_mode = WAL`), scikit-learn (`IsolationForest`), optional Groq / OpenAI / Gemini LLM API integration, optional Supabase S3 Storage (with fallback to local storage). |
| **Auth Type** | Custom HMAC-SHA256 signed bearer token (`payload_b64.sig_b64`). Validated per-request via `Authorization: Bearer <token>`. Session TTL is 8 hours (`28800` seconds). Rate-limited to 5 failed attempts per 300 seconds. |

---

## 2. User Roles & Permissions Matrix

The system defines 5 roles in `app/security.py` (`ROLE_CAPABILITIES`): `requester`, `manager`, `approver`, `hr`, and `admin`.

| Capability / Resource | `requester` | `manager` | `approver` | `hr` | `admin` |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Login Gateway** | `/login` | `/login` | `/login` | `/login` | `/login/admin` |
| **Submit Requests** | ✅ | ✅ | ✅ | ✅ | ❌ |
| **Save / Edit Drafts** | ✅ (own) | ✅ (own) | ✅ (own) | ✅ (own) | ❌ |
| **Withdraw Pending Requests** | ✅ (own) | ✅ (own) | ✅ (own) | ✅ (own) | ❌ |
| **View Personal Requests** (`mine`) | ✅ | ✅ | ✅ | ✅ | ❌ |
| **Access `/dashboard` (My Requests)** | ✅ | ✅ | ✅ | ✅ | ❌ |
| **Review Assigned Queue** (`queue`) | ❌ | ✅ (Tier 1) | ✅ (Tier 2/Finance) | ✅ (Leaves) | ❌ |
| **Approve / Reject Requests** | ❌ | ✅ | ✅ | ✅ | ❌ |
| **Bulk Decisions** (`/api/requests/bulk-decision`)| ❌ | ✅ | ✅ | ✅ | ❌ |
| **Out-of-Office Delegation** | ❌ | ✅ | ✅ | ✅ | ❌ |
| **View Analytics / Predictions** | ❌ | ✅ (Dept) | ✅ (Org) | ✅ (HR) | ✅ (System-wide) |
| **Export Requests to CSV** | ❌ | ✅ | ✅ | ✅ | ✅ |
| **Manage Workflows & Presets** | ❌ | ❌ | ❌ | ❌ | ✅ |
| **Manage Policies & Auto-Approve Rules**| ❌ | ❌ | ❌ | ❌ | ✅ |
| **User Administration** (Create/Suspend) | ❌ | ❌ | ❌ | ✅ (Non-admin) | ✅ (All users) |
| **Review Registration Requests** | ❌ | ❌ | ❌ | ✅ | ✅ |
| **Verify Audit Hash Chain** | ❌ | ❌ | ❌ | ❌ | ✅ |
| **Configure LLM / Chat Settings** | ❌ | ❌ | ❌ | ❌ | ✅ |
| **Retrain Anomaly Detection Model** | ❌ | ❌ | ❌ | ❌ | ✅ |
| **Simulated Email Dispatches View** | ❌ | ❌ | ❌ | ❌ | ✅ |

---

## 3. Data Models & Schema Reference

### 3.1. Entity: `users`
| Field | Type | Nullable | Key / Relation | Description | UI Visibility |
| :--- | :--- | :---: | :--- | :--- | :--- |
| `id` | `INTEGER` | NO | Primary Key | User ID | Badge / ID |
| `username` | `TEXT` | NO | Unique | Username identifier | Visible |
| `email` | `TEXT` | NO | Unique | Work email address | Visible |
| `password_hash` | `TEXT` | NO | PBKDF2-HMAC-SHA256 | Hashed password | **NEVER SHOW** |
| `role` | `TEXT` | NO | Enum | `requester`, `manager`, `approver`, `hr`, `admin` | Visible (Role badge) |
| `department` | `TEXT` | YES | Department name | e.g. `Engineering`, `Finance`, `People Ops` | Visible |
| `full_name` | `TEXT` | YES | Display name | User's full name | Visible |
| `status` | `TEXT` | NO | Default `'active'` | `'active'`, `'pending_approval'`, `'suspended'`, `'rejected'` | Visible (Status pill) |
| `requested_role` | `TEXT` | YES | Requested role | Role requested during registration | Admin/HR view |
| `is_active` | `INTEGER` | NO | Default 1 | `1` (Active), `0` (Suspended/Inactive) | Status toggle |
| `suspension_reason` | `TEXT` | YES | Reason string | Explains account suspension | Admin/HR view |
| `suspended_at` | `TEXT` | YES | ISO timestamp | Date of suspension | Admin/HR view |
| `suspended_by` | `INTEGER` | YES | FK -> `users.id` | User who suspended account | Admin/HR view |
| `created_at` | `TEXT` | NO | ISO timestamp | Account creation date | Visible |

### 3.2. Entity: `workflows`
| Field | Type | Nullable | Key / Relation | Description | UI Visibility |
| :--- | :--- | :---: | :--- | :--- | :--- |
| `id` | `INTEGER` | NO | Primary Key | Workflow ID | Visible |
| `name` | `TEXT` | NO | Workflow title | e.g. `Purchase Order Parallel` | Visible |
| `request_type` | `TEXT` | NO | Enum | `expense_report`, `leave_request`, `purchase_order` | Visible |
| `execution_mode` | `TEXT` | NO | Enum | `sequential`, `parallel` | Visible (Mode badge) |
| `min_amount` | `REAL` | NO | Default 0.0 | Lower bound limit | Visible |
| `max_amount` | `REAL` | NO | Upper bound limit | Upper bound limit | Visible |
| `stages` | `ARRAY` | NO | Parsed JSON array | Array of `WorkflowStage`: `[{"name": "...", "role": "...", "sla_hours": 24}]` | Step visualizer |
| `sla_hours` | `INTEGER` | NO | Overall SLA | Total SLA threshold in hours | Visible |
| `is_active` | `BOOLEAN` | NO | Default `true` | Workflow active status | Toggle |
| `created_at` | `TEXT` | NO | ISO timestamp | Creation timestamp | Visible |

### 3.3. Entity: `policies`
| Field | Type | Nullable | Key / Relation | Description | UI Visibility |
| :--- | :--- | :---: | :--- | :--- | :--- |
| `id` | `INTEGER` | NO | Primary Key | Policy ID | Visible |
| `name` | `TEXT` | NO | Policy name | e.g. `Expense Policy` | Visible |
| `request_type` | `TEXT` | NO | Enum | `expense_report`, `leave_request`, `purchase_order` | Visible |
| `auto_approve_max_amount` | `REAL` | NO | Float threshold | Amounts $\le$ threshold auto-approve if compliant | Visible |
| `max_allowed_amount` | `REAL` | NO | Float threshold | Hard upper ceiling before rejection | Visible |
| `require_attachment_above`| `REAL` | NO | Float threshold | Invoices required for amounts $>$ threshold | Visible |
| `blocked_keywords` | `ARRAY` | NO | Parsed JSON array | Prohibited strings: `["crypto", "casino", ...]` | Chip list |
| `dynamic_adjustment_enabled`| `BOOLEAN` | NO | Flag | Enables AI-recommended rule tuning | Toggle |
| `hr_allow_auto_approval` | `BOOLEAN` | NO | Flag | Allows HR auto-approval on low-risk leaves | Toggle |
| `is_active` | `BOOLEAN` | NO | Default `true` | Policy active status | Toggle |
| `updated_at` | `TEXT` | NO | ISO timestamp | Last modification date | Visible |

### 3.4. Entity: `requests`
| Field | Type | Nullable | Key / Relation | Description | UI Visibility |
| :--- | :--- | :---: | :--- | :--- | :--- |
| `id` | `INTEGER` | NO | Primary Key | Request ticket ID (`#REQ-000X`) | Visible |
| `title` | `TEXT` | NO | Summary title | Request title | Visible |
| `description` | `TEXT` | NO | Detailed rationale | Detailed explanation | Visible |
| `requester_id` | `INTEGER` | NO | FK -> `users.id` | Requester reference | Hidden |
| `requester_name`| `TEXT` | NO | Requester display name| e.g. `Nadia Patel` | Visible |
| `requester_username`| `TEXT` | NO | Requester username | e.g. `nadia.patel` | Visible |
| `department` | `TEXT` | NO | Department name | Submitting department | Visible |
| `workflow_id` | `INTEGER` | NO | FK -> `workflows.id`| Linked workflow ID | Visible |
| `request_type` | `TEXT` | NO | Enum | `expense_report`, `leave_request`, `purchase_order` | Visible (Category chip) |
| `amount` | `REAL` | NO | Nominal amount | Amount or number of days | Visible |
| `currency` | `TEXT` | NO | Default `'USD'` | `USD`, `EUR`, `GBP`, `INR`, `JPY`, `CAD`, `AUD`, `CHF`, `Days` | Visible |
| `amount_usd` | `REAL` | NO | Float normalized | Standardized value in USD | Visible / Analytics |
| `urgency` | `TEXT` | NO | Enum | `low`, `normal`, `high`, `urgent` | Priority chip |
| `status` | `TEXT` | NO | Enum | `draft`, `pending`, `in_review`, `flagged`, `approved`, `rejected`, `withdrawn` | Status pill |
| `current_stage_index`| `INTEGER` | NO | 0-indexed integer | Current review stage index | Step progress bar |
| `is_anomaly` | `BOOLEAN` | NO | Boolean flag | Machine-learning anomaly flag | Warning badge |
| `anomaly_score` | `REAL` | YES | IsolationForest score | Anomaly decision score (0.0 to 1.0) | Reviewer/Admin view |
| `anomaly_reasons` | `ARRAY` | NO | Parsed JSON array | Strings explaining reasons for flagging | Anomaly alert box |
| `nlp_extracted` | `OBJECT` | NO | Parsed JSON object | Extracted metadata `{amount, currency, keywords, ...}` | Details drawer |
| `auto_approved` | `BOOLEAN` | NO | Boolean flag | Whether request was auto-approved | Badge |
| `is_draft` | `BOOLEAN` | NO | Boolean flag | True if saved as unsubmitted draft | Badge |
| `is_withdrawn` | `BOOLEAN` | NO | Boolean flag | True if withdrawn by requester | Badge |
| `rejection_reason`| `TEXT` | YES | Structured reason code| Rejection reason taxonomy code | Visible if rejected |
| `ai_recommendation`| `TEXT` | YES | Enum | `approve`, `review`, `reject` | Reviewer/Admin view |
| `ai_confidence` | `REAL` | YES | Float (0.0 to 1.0) | Model confidence | Reviewer/Admin view |
| `ai_risk_score` | `REAL` | YES | Float (0.0 to 1.0) | Risk probability score | Reviewer/Admin view |
| `ai_explanation` | `TEXT` | YES | Explanation string | Model reasoning (Hidden from requesters) | Reviewer/Admin view |
| `due_at` | `TEXT` | YES | ISO timestamp | SLA deadline timestamp | SLA Countdown |
| `completed_at` | `TEXT` | YES | ISO timestamp | Date resolved | Visible |
| `created_at` | `TEXT` | NO | ISO timestamp | Date created | Visible |
| `updated_at` | `TEXT` | NO | ISO timestamp | Date modified | Visible |

---

## 4. Full API Contract Table (Every Route)

Base URL: `http://localhost:5000/api` (or `/api` with Vite Proxy)  
Auth Header: `Authorization: Bearer <token>`

| # | Method | URL Path | Auth Required | Request Params / Body | Exact Response JSON Shape |
|---|:---|:---|:---:|:---|:---|
| 1 | `GET` | `/api/health` | No | None | `{"status": "ok", "database": "sqlite_wal", "storage_backend": "supabase", "ai_model_trained": true, "scheduler": {"is_running": true, ...}, "total_requests": 9}` |
| 2 | `POST` | `/api/auth/login` | No | `{"username": "...", "password": "..."}` | `{"token": "...", "user": {"id": 1, "username": "...", "email": "...", "role": "requester", "department": "...", "full_name": "..."}}` |
| 3 | `POST` | `/api/auth/admin/login` | No | `{"username": "...", "password": "..."}` | `{"token": "...", "user": {"id": 5, "username": "sysadmin", "email": "...", "role": "admin", "department": "...", "full_name": "..."}}` |
| 4 | `POST` | `/api/auth/register`<br>`POST /api/auth/request-access` | No | `{"username": "...", "password": "...", "full_name": "...", "email": "...", "department": "...", "role": "requester"}` | `{"message": "Access request submitted successfully for administrator approval.", "user_id": 6}` |
| 5 | `GET` | `/api/auth/me` | Bearer | None | `{"user": {"id": 1, "username": "...", "email": "...", "role": "...", "capabilities": [...], "stats": {"total_submitted": 8, "pending_count": 1, "approved_count": 6, "rejected_count": 1, "total_amount_spent": 10253.0}}}` |
| 6 | `PATCH` | `/api/auth/profile` | Bearer | `{"full_name": "...", "email": "...", "new_password": "...", "current_password": "..."}` | `{"message": "Profile updated successfully.", "user": {...}}` |
| 7 | `GET` | `/api/admin/access-requests` | Bearer (`admin`, `hr`) | None | `{"requests": [{"id": 6, "username": "...", "full_name": "...", "email": "...", "requested_role": "requester", "department": "...", "status": "pending_approval", "created_at": "..."}]}` |
| 8 | `POST` | `/api/admin/access-requests/<id>/decision` | Bearer (`admin`, `hr`) | `{"decision": "approve", "role": "requester"}` or `{"decision": "reject", "rejection_reason": "..."}` | `{"message": "Access request approved.", "user_id": 6, "assigned_role": "requester"}` |
| 9 | `GET` | `/api/users` | Bearer (`admin`, `hr`) | None | `{"users": [{"id": 1, "username": "...", "full_name": "...", "email": "...", "role": "requester", "department": "...", "status": "active", "is_active": 1, "suspended_at": null, "suspension_reason": null, "created_at": "..."}]}` |
| 10 | `POST` | `/api/users` | Bearer (`admin`, `hr`) | `{"username": "...", "password": "...", "full_name": "...", "email": "...", "role": "...", "department": "..."}` | `{"message": "User account created successfully.", "user_id": 7}` |
| 11 | `PATCH` | `/api/users/<id>` | Bearer (`admin`, `hr`) | `{"full_name": "...", "email": "...", "role": "...", "department": "...", "is_active": 1, "password": "..."}` | `{"message": "User updated successfully.", "user": {...}}` |
| 12 | `POST` | `/api/users/<id>/suspend` | Bearer (`admin`, `hr`) | `{"reason": "Security Policy Violation"}` | `{"message": "User account suspended successfully."}` |
| 13 | `POST` | `/api/users/<id>/reactivate` | Bearer (`admin`, `hr`) | None | `{"message": "User account reactivated successfully."}` |
| 14 | `GET` | `/api/requests` | Bearer | Query: `scope=mine\|queue\|all`, `status=pending\|approved` | `{"requests": [{"id": 41, "title": "...", "description": "...", "amount": 150.0, "currency": "USD", "amount_usd": 150.0, "urgency": "normal", "status": "approved", "is_anomaly": false, "anomaly_reasons": [], "current_stage_index": 0, "created_at": "...", "requester_name": "...", ...}]}` |
| 15 | `POST` | `/api/requests` | Bearer | Multipart or JSON: `{"title": "...", "description": "...", "amount": 150.0, "currency": "USD", "workflow_id": 1, "urgency": "normal", "save_draft": false}` | `{"status": "approved", "request_id": 41, "ai_evaluation": {"is_anomaly": false, "anomaly_score": 0.47, "recommendation": "approve", "explanation": "...", "auto_approve_eligible": true}}` |
| 16 | `GET` | `/api/requests/<id>` | Bearer | None | `{"request": {...}, "tasks": [{"id": 1, "stage_index": 0, "assigned_role": "manager", "status": "pending", "due_at": "..."}], "approvals": [{"id": 40, "approver_name": "...", "decision": "approved", "comment": "...", "created_at": "..."}], "attachments": [{"id": 1, "original_filename": "invoice.pdf", "size_bytes": 145000, "content_type": "application/pdf"}]}` |
| 17 | `PUT` | `/api/requests/<id>` | Bearer (Owner) | JSON: `{"title": "...", "description": "...", "amount": 200.0, "currency": "USD", "urgency": "high"}` | `{"message": "Draft updated successfully.", "request_id": 42}` |
| 18 | `POST` | `/api/requests/<id>/submit-draft` | Bearer (Owner) | None | `{"message": "Draft request submitted for review.", "request_id": 42, "status": "pending"}` |
| 19 | `POST` | `/api/requests/<id>/withdraw` | Bearer (Owner) | None | `{"message": "Request successfully withdrawn.", "request_id": 41}` |
| 20 | `POST` | `/api/requests/<id>/decision` | Bearer (`manager`, `approver`, `hr`, `admin`) | `{"decision": "approved", "comment": "Verified"}` or `{"decision": "rejected", "comment": "...", "rejection_reason": "MISSING_DOCS"}` | `{"message": "Approval recorded successfully.", "request_id": 41, "status": "approved"}` |
| 21 | `POST` | `/api/requests/bulk-decision` | Bearer (`manager`, `approver`, `hr`, `admin`) | `{"request_ids": [38, 39], "decision": "approved", "comment": "Batch approved"}` | `{"message": "Processed 2 request decisions.", "results": [{"request_id": 38, "status": "approved"}, ...], "successful_count": 2, "failure_count": 0}` |
| 22 | `GET` | `/api/requests/<id>/attachments/<attachment_id>` | Bearer | None | Binary file stream (`application/pdf`, `image/png`, etc.) |
| 23 | `GET` | `/api/rejection-reasons` | Bearer | None | `{"rejection_reasons": [{"code": "MISSING_DOCS", "label": "Missing or Illegible Receipts"}, {"code": "BUDGET_EXCEEDED", "label": "Exceeds Allocated Budget"}, ...]}` |
| 24 | `POST` | `/api/chat` | Bearer | `{"message": "Draft a travel expense for $450 to attend Chicago Tech Conf", "conversation_history": []}` | `{"reply": "I have created a draft for you.", "intent": "create_draft", "draft_payload": {"title": "Chicago Tech Conf", "amount": 450.0, "currency": "USD", "request_type": "expense_report", "workflow_id": 1, "urgency": "normal"}}` |
| 25 | `GET` | `/api/chat/config` | Bearer (`admin`) | Headers: `X-LLM-API-Key`, `X-LLM-Provider` | `{"configured": true, "provider": "groq", "model": "llama-3.3-70b-versatile", "masked_key": "gsk_...H6"}` |
| 26 | `POST` | `/api/chat/config` | Bearer (`admin`) | `{"api_key": "gsk_...", "provider": "groq", "model": "...", "base_url": ""}` | `{"message": "LLM configuration saved successfully."}` |
| 27 | `GET` | `/api/chat/finetune-dataset` | Bearer (`admin`) | None | `{"dataset": [{"messages": [{"role": "user", "content": "..."}, {"role": "assistant", "content": "..."}]}], "sample_count": 24}` |
| 28 | `POST` | `/api/nlp/analyze` | Bearer | `{"text": "Need $350 for hotel in Berlin"}` | `{"extracted": {"amount": 350.0, "currency": "USD", "keywords": ["hotel", "berlin"], "request_type": "expense_report", "urgency": "normal"}}` |
| 29 | `GET` | `/api/storage/config` | Bearer (`admin`) | None | `{"backend": "supabase", "supabase_configured": true, "supabase_url": "https://yuat...co", "bucket": "approval-attachments", "masked_key": "sb_...Rd"}` |
| 30 | `POST` | `/api/storage/config` | Bearer (`admin`) | `{"supabase_url": "...", "supabase_key": "...", "bucket": "..."}` | `{"message": "Storage configuration updated."}` |
| 31 | `GET` | `/api/workflows` | Bearer | None | `{"workflows": [{"id": 1, "name": "Standard Expense Sequential", "request_type": "expense_report", "execution_mode": "sequential", "sla_hours": 48, "is_active": true, "stages": [{"name": "Manager Review", "role": "manager", "sla_hours": 24}, ...]}]}` |
| 32 | `POST` | `/api/workflows` | Bearer (`admin`) | `{"name": "...", "request_type": "purchase_order", "execution_mode": "parallel", "sla_hours": 48, "stages": [...]}` | `{"message": "Workflow created successfully.", "workflow_id": 4}` |
| 33 | `PATCH` | `/api/workflows/<id>` | Bearer (`admin`) | `{"name": "...", "execution_mode": "sequential", "sla_hours": 36, "stages": [...], "is_active": true}` | `{"message": "Workflow updated successfully."}` |
| 34 | `GET` | `/api/workflows/routing-handlers` | Bearer (`admin`) | None | `{"expense_report": {"current_mode": "manager_and_finance", "available_modes": ["manager_only", "manager_and_finance", "parallel_review"]}, ...}` |
| 35 | `POST` | `/api/workflows/routing-handlers` | Bearer (`admin`) | `{"request_type": "expense_report", "handler_mode": "manager_and_finance"}` | `{"message": "Routing handler updated successfully for expense_report."}` |
| 36 | `POST` | `/api/workflows/escalate` | Bearer (`admin`, `manager`) | None | `{"scanned_tasks": 4, "escalated_count": 1, "escalations": [{"request_id": 39, "stage": "Manager Review", "escalated_to": "urgent"}]}` |
| 37 | `GET` | `/api/policies` | Bearer | None | `{"policies": [{"id": 1, "name": "Expense Policy", "request_type": "expense_report", "auto_approve_max_amount": 250.0, "max_allowed_amount": 15000.0, "require_attachment_above": 300.0, "blocked_keywords": ["casino", "crypto"], "dynamic_adjustment_enabled": true, "hr_allow_auto_approval": true, "is_active": true}]}` |
| 38 | `PATCH` | `/api/policies/<id>` | Bearer (`admin`, `hr`) | `{"auto_approve_max_amount": 300.0, "max_allowed_amount": 20000.0, "require_attachment_above": 350.0, "blocked_keywords": ["crypto"], "is_active": true}` | `{"message": "Policy updated successfully."}` |
| 39 | `POST` | `/api/policies/<id>/apply-dynamic-rule` | Bearer (`admin`) | None | `{"message": "Dynamic rule proposal applied.", "policy_id": 1, "new_auto_approve_max": 280.0}` |
| 40 | `GET` | `/api/notifications` | Bearer | None | `{"notifications": [{"id": 30, "user_id": 1, "title": "Auto-Approved: ...", "message": "...", "category": "status_update", "request_id": 41, "is_read": 0, "created_at": "..."}]}` |
| 41 | `POST` | `/api/notifications/<id>/read` | Bearer | None | `{"ok": true}` |
| 42 | `POST` | `/api/notifications/read-all` | Bearer | None | `{"ok": true}` |
| 43 | `POST` | `/api/notifications/sweep` | Bearer (`admin`, `manager`, `approver`, `hr`) | None | `{"reminders_sent": 2, "overdue_tickets_checked": 5}` |
| 44 | `GET` | `/api/notifications/emails` | Bearer | None (Admin gets all, staff gets own) | `{"emails": [{"id": 19, "recipient_email": "...", "recipient_name": "...", "subject": "...", "body": "...", "category": "status_update", "delivery_status": "simulated", "created_at": "..."}]}` |
| 45 | `GET` | `/api/delegations` | Bearer | None | `{"delegations": [{"id": 1, "user_id": 2, "delegator_name": "Rohan Mehta", "delegate_user_id": 3, "delegate_name": "Claire Chen", "start_date": "2026-11-25", "end_date": "2026-11-30", "is_active": 1, "notes": "Vacation"}]}` |
| 46 | `POST` | `/api/delegations` | Bearer (`manager`, `approver`, `hr`, `admin`) | `{"delegate_user_id": 3, "start_date": "2026-11-25", "end_date": "2026-11-30", "notes": "Vacation"}` | `{"message": "Delegation created successfully.", "delegation_id": 2}` |
| 47 | `DELETE` | `/api/delegations/<id>` | Bearer | None | `{"message": "Delegation revoked successfully."}` |
| 48 | `GET` | `/api/delegations/colleagues` | Bearer | None | `{"colleagues": [{"id": 2, "username": "rohan.mehta", "full_name": "Rohan Mehta", "role": "manager", "department": "Engineering"}, ...]}` |
| 49 | `GET` | `/api/analytics/dashboard` | Bearer | None | `{"summary": {"total_requests": 9, "approved_requests": 7, "rejected_requests": 1, "active_requests": 1, "anomaly_requests": 2, "auto_approved_requests": 6, "total_amount": 10253.0, "approval_rate_pct": 77.8, "auto_approval_rate_pct": 66.7, "avg_cycle_time_hours": 0.33}, "by_status": [{"status": "approved", "count": 7}, ...], "by_type": [{"request_type": "expense_report", "count": 3, "total_amount": 10090.0}, ...]}` |
| 50 | `GET` | `/api/analytics/predictions` | Bearer (`manager`, `approver`, `hr`, `admin`) | None | `{"forecast": [...], "bottlenecks": [{"stage": "Manager Review", "avg_delay_hours": 3.4}], "flagged_anomalies": [...]}` |
| 51 | `GET` | `/api/analytics/optimizations` | Bearer (`manager`, `approver`, `hr`, `admin`) | None | `{"dynamic_rule_proposals": [{"policy_id": 1, "suggested_auto_approve_max": 280.0, "reason": "98% approval rate with zero fraud flags"}], "insights": [...]}` |
| 52 | `GET` | `/api/analytics/role-dashboard` | Bearer | None | `{"role": "requester", "stats": {"my_total": 8, "my_active": 1, "my_approved": 6, "my_rejected": 1}, "recent_requests": [...]}` |
| 53 | `GET` | `/api/analytics/export.csv` | Bearer (`manager`, `approver`, `hr`, `admin`) | Query: `status`, `request_type`, `department`, `start_date`, `end_date` | CSV File download (`Content-Type: text/csv`) |
| 54 | `GET` | `/api/audit` | Bearer (`admin`) | None | `{"audit_logs": [{"id": 82, "actor_id": 1, "actor_username": "nadia.patel", "action": "CREATE_REQUEST", "entity_type": "request", "entity_id": 41, "details_json": "...", "prev_hash": "...", "entry_hash": "...", "created_at": "..."}]}` |
| 55 | `GET` | `/api/audit/verify` | Bearer (`admin`) | None | `{"valid": true, "entries_verified": 82, "genesis_intact": false}` |
| 56 | `POST` | `/api/ai/retrain` | Bearer (`admin`) | None | `{"trained": true, "samples_used": 45, "message": "Anomaly detection model retrained successfully."}` |

---

## 5. Pages & Screens Inventory

| Page Name | Route | Role Access | Primary APIs Used | Key User Actions |
| :--- | :--- | :--- | :--- | :--- |
| **Staff Login** | `/login` | Public | `POST /api/auth/login` | Log in as requester, manager, approver, or hr; toggle theme; switch to registration or admin link |
| **Admin Gateway** | `/login/admin` | Public | `POST /api/auth/admin/login` | Dedicated IT Administrator security gateway |
| **Access Registration** | `/register` | Public | `POST /api/auth/register` | Submit corporate access request with target role and department |
| **My Requests (Dashboard)** | `/dashboard` | `requester`, `manager`, `approver`, `hr` | `GET /api/requests?scope=mine`<br>`GET /api/auth/me`<br>`GET /api/notifications` | View personal claims, request stats, quick submit button, AI chat launcher |
| **Review Queue** | `/queue` | `manager`, `approver`, `hr` | `GET /api/requests?scope=queue`<br>`POST /api/requests/bulk-decision` | Inspect assigned tasks, batch approve/reject, view anomaly indicators |
| **Analytics Command Center**| `/analytics` | `manager`, `approver`, `hr`, `admin` | `GET /api/analytics/dashboard`<br>`GET /api/analytics/predictions`<br>`GET /api/analytics/export.csv` | View KPI cards, SLA bottlenecks, anomaly trends, export CSV report |
| **New Request Form** | `/requests/new` | `requester`, `manager`, `approver`, `hr` | `GET /api/workflows`<br>`GET /api/policies`<br>`POST /api/requests`<br>`POST /api/nlp/analyze` | Multi-step form, currency picker, dropzone attachment upload, AI draft insertion |
| **Request Detail & History** | `/requests/:id` | All authenticated | `GET /api/requests/:id`<br>`POST /api/requests/:id/decision`<br>`POST /api/requests/:id/withdraw` | Step progress visualizer, attachment viewer, reviewer decision form with rejection taxonomy |
| **Out-of-Office Delegations**| `/delegations` | `manager`, `approver`, `hr` | `GET /api/delegations`<br>`POST /api/delegations`<br>`DELETE /api/delegations/:id`<br>`GET /api/delegations/colleagues` | Assign proxy reviewer during vacation, view active delegation schedules |
| **User Governance** | `/admin/users` | `admin`, `hr` | `GET /api/users`<br>`GET /api/admin/access-requests`<br>`POST /api/admin/access-requests/:id/decision`<br>`POST /api/users/:id/suspend`<br>`POST /api/users/:id/reactivate` | Manage user roster, approve registration requests, suspend/reactivate accounts |
| **Workflow Configurator** | `/admin/workflows`| `admin` strictly | `GET /api/workflows`<br>`POST /api/workflows`<br>`PATCH /api/workflows/:id`<br>`GET /api/policies`<br>`PATCH /api/policies/:id` | Configure step orders, roles, SLAs, routing presets, and policy thresholds |
| **Cryptographic Audit** | `/admin/audit` | `admin` strictly | `GET /api/audit`<br>`GET /api/audit/verify` | Inspect tamper-evident ledger, run cryptographic chain verification test |
| **System Settings** | `/admin/settings` | `admin` strictly | `GET /api/chat/config`<br>`POST /api/chat/config`<br>`GET /api/storage/config`<br>`POST /api/storage/config`<br>`GET /api/notifications/emails`<br>`POST /api/ai/retrain` | Configure LLM API keys, Supabase credentials, inspect simulated emails, retrain AI model |

---

## 6. Component Inventory with States

### 6.1. Layout
- **AppNavbar**: Top bar with brand logo, Role badge, Search input, Notification Bell with unread counter badge, Dark/Light mode toggle, and User Profile Dropdown.
- **AppSidebar**: Collapsible navigation bar. Dynamically filters routes based on `user.role` (e.g. requester hides `/queue` and `/admin/*`; non-admin hides `/admin/*`).
- **PageHeader**: Standardized header with page title, breadcrumb links, and primary action buttons (e.g., `+ New Request`).
- **Footer**: Subtle footer with system version, database status badge, and legal/privacy links.

### 6.2. Cards & Stat Widgets
- **MetricCard**: Key metric figure (e.g., "$10,253", "77.8% Approval Rate"), delta indicator, and mini sparkline.
  - *Loading*: Skeleton text box with shimmer animation.
  - *Empty*: Displays `0` or `N/A`.
  - *Error*: Subtle red border with retry icon.
- **RequestCard (Mobile / Grid View)**: Shows Request `#ID`, Title, Requester Avatar, Amount + Currency, Status pill, and Anomaly warning icon if `is_anomaly == true`.

### 6.3. Tables & Lists
- **RequestTable**:
  - *Columns*: Selection Checkbox (for bulk actions), Request ID, Requester, Title & Type, Amount (USD Normalized), Urgency, Submission Date, Current Stage, Status, Actions dropdown.
  - *Filters*: Text search, Status dropdown (`All`, `Pending`, `Approved`, `Rejected`), Urgency dropdown, Date range.
  - *Sorting*: Clickable headers on `Amount`, `Date`, `Urgency`.
  - *Loading State*: 5-row skeleton table with pulsating rows.
  - *Empty State*: Clean illustration with "No requests found matching your filters" and "Clear Filters" button.
  - *Error State*: Alert banner with "Failed to load requests from server" and "Retry" button.
- **AuditTable**: Monospace hash columns (`prev_hash`, `entry_hash`), user, action, entity, timestamp, and JSON expander modal.

### 6.4. Forms & Modals
- **RequestSubmissionForm**:
  - Fields: Title (text, min 3 chars), Request Type / Workflow (dropdown), Amount (numeric, > 0), Currency (dropdown), Urgency (radio group), Rationale (textarea), Document Upload (drag-and-drop dropzone up to 10MB).
  - Validation: Client-side validation prevents submission if required fields are missing or file exceeds 10MB.
- **DecisionModal**:
  - For Approve: Optional reviewer comment.
  - For Reject: Mandatory Rejection Reason dropdown (from `/api/rejection-reasons`) + mandatory comment.
- **DelegationModal**: Date picker range (Start Date, End Date), Delegate colleague dropdown.
- **AIChatDrawer**: Sliding side-sheet containing conversational AI interface, message history, suggested prompt pills, and "Apply to Form" draft insertion button.

---

## 7. Step-by-Step User Flows

### Flow 1: Staff Registration & Self-Service Onboarding
1. User arrives at `/login` and clicks **"Request Account"**.
2. Navigates to `/register`. Enters Full Name, Email, Username, Password, Department, and Requested Role (`requester`, `manager`, `approver`, or `hr`).
3. Submits form -> calls `POST /api/auth/register`.
4. Backend creates user with `status: "pending_approval"`, `is_active: 0`.
5. Frontend displays: *"Access request submitted. An HR officer or administrator will review your account."*
6. An HR officer or Admin logs in, opens `/admin/users` -> **Access Requests** tab.
7. HR reviews request and clicks **"Approve"** -> calls `POST /api/admin/access-requests/<id>/decision` with `{"decision": "approve"}`.
8. User is activated (`status: "active"`, `is_active: 1`). User can now log in at `/login`.

### Flow 2: Standard Staff Login vs Dedicated Admin Gateway
- **Standard Staff Journey**:
  1. Employee visits `/login`.
  2. Enters credentials (e.g. `nadia.patel` / `ReqPass#2026`).
  3. Clicks **"Sign In"** -> `POST /api/auth/login`.
  4. Backend checks: If user role is `admin`, rejects with `403 Forbidden: "Admin users must log in via the Admin portal"`.
  5. Otherwise, returns JWT token + user profile.
  6. Frontend stores token in `localStorage.setItem('ams_access_token', token)` and redirects to `/dashboard` (or `/queue` if reviewer).
- **IT Administrator Journey**:
  1. Admin visits `/login/admin`.
  2. Enters credentials (e.g. `sysadmin` / `AdminGate#2026`).
  3. Clicks **"Sign In as Admin"** -> `POST /api/auth/admin/login`.
  4. Backend verifies user role is strictly `admin`. Rejects non-admin staff with `403 Forbidden`.
  5. On success, redirects to `/analytics` (IT Command Center).

### Flow 3: Request Submission with Live AI Assistant & Attachment Upload
1. Requester navigates to `/requests/new`.
2. Option A (Manual): Selects Workflow (e.g. *Purchase Order Parallel*), enters Title, Amount ($150.00), Currency (USD), Urgency (Normal), and Description.
3. Option B (AI Assistant): Clicks **"AI Assistant"** pill. Floating chat drawer slides out. User types: *"Need to purchase 2 new monitors for dev station $150 USD"*. Chatbot calls `POST /api/chat`, responds with structured draft payload, and user clicks **"Apply to Form"**.
4. User drops PDF receipt/quote into dropzone. File is validated (size < 10MB, extension `.pdf`, `.png`, `.jpg`).
5. Clicks **"Submit Request"** -> calls `POST /api/requests` with form-data.
6. Backend processes policy check:
   - Evaluates IsolationForest anomaly score.
   - Evaluates auto-approval threshold: If compliant and $\le$ policy threshold, automatically marks status as `approved`.
   - If above threshold, assigns Step 1 approval task to designated role (e.g. `manager`).
7. User receives success toast and is redirected to `/requests/:id` to view real-time timeline.

### Flow 4: Reviewer Decision with Rejection Taxonomy
1. Manager or Approver logs in and navigates to `/queue`.
2. Sees pending review tasks assigned to their role or delegated to them.
3. Clicks a request row to inspect full details at `/requests/:id`.
4. Inspects request rationale, normalized USD amount, and uploaded PDF attachment.
5. If flagged as Anomaly (`is_anomaly == true`), an alert box displays reasons (e.g., *"Amount exceeds 95th percentile"*).
6. **If Approving**: Clicks **"Approve"**, enters optional comment, clicks Confirm -> calls `POST /api/requests/:id/decision` with `{"decision": "approved", "comment": "..."}`.
7. **If Rejecting**: Clicks **"Reject"** -> Modal opens with required **Rejection Reason Dropdown** (populated from `GET /api/rejection-reasons`: *Missing Documentation*, *Budget Exceeded*, *Policy Violation*, etc.) + required comment -> calls `POST /api/requests/:id/decision` with `{"decision": "rejected", "rejection_reason": "MISSING_DOCS", "comment": "Please attach official invoice"}`.
8. Status updates immediately, and audit log records the decision.

### Flow 5: Bulk Multi-Request Decisions
1. Finance Approver opens `/queue`.
2. Checks checkboxes on 3 low-risk routine expense claims.
3. Floating bottom bar appears: *"3 requests selected: [Bulk Approve] [Bulk Reject]"*.
4. Approver clicks **"Bulk Approve"**, enters comment *"Verified under Q4 departmental allowance"*.
5. Frontend calls `POST /api/requests/bulk-decision` with `{"request_ids": [38, 39, 41], "decision": "approved"}`.
6. Backend processes each ticket within a transaction and returns batch results.
7. Table updates automatically with checkmark success badges.

### Flow 6: Out-of-Office (OOO) Temporary Delegation
1. Manager prepares for leave, visits `/delegations`.
2. Clicks **"+ Create Delegation"**.
3. Selects start date (e.g. `2026-11-25`), end date (`2026-11-30`), selects colleague from dropdown (fetched via `GET /api/delegations/colleagues`), and adds notes.
4. Submits form -> calls `POST /api/delegations`.
5. During the active window, any request routed to `manager` automatically appears in the proxy colleague's `/queue`.
6. Manager can click **"Revoke"** at any time -> calls `DELETE /api/delegations/:id`.

### Flow 7: Account Governance & User Suspension
1. Admin or HR officer navigates to `/admin/users`.
2. Views searchable roster of all employees.
3. To suspend an account: Clicks user action dropdown -> **"Suspend User"**.
4. Enters suspension reason (e.g., *"Security Policy Violation"*).
5. Frontend calls `POST /api/users/:id/suspend` with `{"reason": "..."}`.
6. Account status changes to `suspended` (`is_active: 0`).
7. If that user tries to log in, backend rejects with `403 Forbidden: "Account is suspended. Contact HR or Administrator."`.
8. Admin/HR can later click **"Reactivate User"** -> calls `POST /api/users/:id/reactivate`.

### Flow 8: Cryptographic Hash Chain Audit Verification
1. IT Compliance Officer / Admin opens `/admin/audit`.
2. Views ledger of all actions (`CREATE_REQUEST`, `APPROVE_REQUEST`, `USER_SUSPENDED`, etc.) showing each entry's SHA-256 `entry_hash` and linked `prev_hash`.
3. Clicks **"Verify Hash Chain Integrity"** button in top header.
4. Frontend calls `GET /api/audit/verify`.
5. Backend verifies every block sequentially: recalculates `SHA256(prev_hash | created_at | actor_id | ...)` and confirms match.
6. Returns `{"valid": true, "entries_verified": 82}`.
7. Screen displays green compliance shield badge: *"82/82 Audit blocks cryptographically verified. Zero tampering detected."*

---

## 8. Auth & State Architecture

- **Token Storage**: In `localStorage` under key `ams_access_token`. User profile stored under `ams_user_data`.
- **Session Duration**: 8 hours (`28800` seconds).
- **Global Error Handling**: On any `401 Unauthorized` response:
  ```typescript
  localStorage.removeItem('ams_access_token');
  localStorage.removeItem('ams_user_data');
  window.location.href = '/login';
  ```
- **Global State Stores (Zustand / React Context)**:
  - `auth`: `{ user: User | null, token: string | null, isAuthenticated: boolean, role: Role | null, logout: () => void }`
  - `theme`: `{ theme: 'dark' | 'light', toggleTheme: () => void }`
  - `notifications`: `{ unreadCount: number, items: Notification[], refresh: () => void }`

---

## 9. UX Requirements

- **Realtime / Polling**: Short polling interval (30 seconds) or TanStack Query window-focus refetches on `/queue` and `/notifications`.
- **File Uploads**: Drag-and-drop dropzone supporting `.pdf`, `.png`, `.jpg`, `.csv`, `.docx` up to 10MB. Shows progress bar and preview chip.
- **Client-Side Search**: Instant client-side search across tables with debounced input (300ms).
- **Accessibility & Contrast**: Full WCAG 2.1 AA compliance with minimum $4.5:1$ contrast across both dark and light modes. Keyboard navigability on all modals (ESC to close, focus traps).

---

## 10. Design Tokens & Theme System — Ice Blue & Tangerine (Light) / Charcoal Obsidian & Tangerine (Dark)

### 10.1. Design Philosophy & Core Rules
- **Source of Truth:** Centralized CSS custom properties in `app/static/css/styles.css` (`:root[data-theme="light"]` and `:root[data-theme="dark"]`).
- **Typography:** `Plus Jakarta Sans` and `Inter` loaded in `app/templates/index.html`, with `tabular-nums` for numeric metrics and currency values.
- **WCAG AA+ Contrast Discipline:** Light mode pairs Mid Navy (`#1E3A5F`) on Ice Blue (`#E9F0F5`) and Deep Navy (`#0C1A2E`) on Tangerine (`#FF693D`) buttons; Dark mode pairs `#F3F4F6` on `#0E1013` and `#0E1013` on `#FF7A50`.
- **Accessibility:** Native `<button>` controls for interactive pills, `:focus-visible` outlines (`2px solid var(--fant-interactive)`), and `@media (prefers-reduced-motion: reduce)` support.

### 10.2. Core Palette Tokens

| Token | Light Theme | Dark Theme | Usage |
| :--- | :--- | :--- | :--- |
| **`--canvas-bg`** | `#E9F0F5` (Ice Blue) | `#0E1013` (Charcoal Obsidian) | Main viewport background |
| **`--surface-card`** | `#FFFFFF` (White) | `#181A1F` (Charcoal Onyx) | Cards, panels, dropdowns, modals |
| **`--surface-soft`** | `#DFE8EF` | `#21242C` | Table headers, chips, secondary surfaces |
| **`--surface-subtle`** | `#EAF1F6` | `#1C1E24` | Inset surfaces, subtle backgrounds |
| **`--border-main`** | `#C8D7E3` | `#2E323B` | Structural borders & dividers |
| **`--border-soft`** | `#DDE7F0` | `#252830` | Table rows & subtle dividers |
| **`--text-primary`** | `#1E3A5F` (Mid Navy) | `#F3F4F6` | Titles, metrics, primary data text |
| **`--text-secondary`** | `#4A6582` | `#9CA3AF` | Labels, descriptions, secondary text |
| **`--text-muted`** | `#627D98` | `#6B7280` | Timestamps, placeholders, muted labels |

### 10.3. Accent & Semantic Status Tokens

| Semantic Role | Light Value | Dark Value | Usage |
| :--- | :--- | :--- | :--- |
| **Primary Accent (`--accent-tangerine`)** | `#FF693D` | `#FF7A50` | Primary CTAs, active indicators, brand dot |
| **Accent Button Label (`--accent-label`)** | `#0C1A2E` | `#0E1013` | High-contrast label on Tangerine buttons |
| **Accent Text (`--accent-text`)** | `#B83A14` | `#FF9A7B` | Links, inline accent text, active borders |
| **Success (`--semantic-success`)** | `#0D7A46` | `#34D399` | Approved status, verified hash chains |
| **Warning (`--semantic-warning`)** | `#9A5805` | `#FBBF24` | Pending / In Review status, SLA warnings |
| **Danger (`--semantic-danger`)** | `#C5221F` | `#F87171` | Rejected status, flagged anomalies |
| **Info (`--semantic-info`)** | `#1A68B8` | `#60A5FA` | Informational alerts and badges |

---

## 11. Architecture Clarifications & Backend Resolutions

1. **`GET /api/workflows`**: Returns `{"workflows": [...]}`. The database column `stages_json` is parsed by Flask and returned as `stages: Array<WorkflowStage>`. The field is named `stages` (NOT `steps`).
2. **`GET /api/policies`**: Returns `{"policies": [...]}`. The database column `blocked_keywords_json` is parsed and returned as `blocked_keywords: string[]`. Booleans (`dynamic_adjustment_enabled`, `hr_allow_auto_approval`, `is_active`) are real booleans.
3. **`GET /api/requests`**: Returns `{"requests": [...]}` (an object containing a `requests` array, NOT a bare array).
4. **`GET /api/requests/:id`**: Returns a single consolidated object containing `{ "request": {...}, "tasks": [...], "approvals": [...], "attachments": [...] }`. No separate API calls are needed to render the approval history or task list.
5. **Request Urgency**: The field is named `urgency` in the backend (with values `"low"`, `"normal"`, `"high"`, `"urgent"`), rather than `priority`.
6. **Decision Endpoint**: The single decision endpoint is `POST /api/requests/<id>/decision` (not `/action`). The bulk decision endpoint is `POST /api/requests/bulk-decision` (not `/bulk-action`).
7. **Draft Submission**: The endpoint is `POST /api/requests/<id>/submit-draft` (not `/submit`).
8. **Simulated Emails**: The endpoint is `GET /api/notifications/emails` (not `/api/email-dispatches`).
9. **CORS**: `flask-cors` is installed and initialized on `app` with `origins: "*"` and all methods/headers enabled.
