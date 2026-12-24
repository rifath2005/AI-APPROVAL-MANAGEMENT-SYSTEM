# Project Tasks & Implementation Plan — Approval Management System Using AI

**Document Purpose:** Catalogs the execution status of all phases and tasks required to build, test, deploy, and maintain the system. Reflects the **zero-cost / free implementation choices** selected to satisfy all requirements without paid enterprise overhead.

---

## Phase 1: Requirement Gathering and Analysis
- [x] **T1.1 — Finalize Detailed Functional & Non-Functional Requirements**
  - *Completed via Free Implementation:* Locked down request types (`expense_report`, `leave_request`, `purchase_order`), 5-tier RBAC (`requester`, `manager`, `approver`, `hr`, `admin`), isolated admin login gateway, and automated low-risk thresholds.
- [x] **T1.2 — Define Key Features & User Stories**
  - *Completed via Free Implementation:* Implemented user stories covering multi-level sequential & parallel approval workflows, in-app and SMTP email notifications, automated SLA reminders, audit logging, and AI decision support (auto-approval, anomaly alerts, browser Web Speech API voice & chat NLP).
- [x] **T1.3 — Finalize Technical Stack & Cloud Provider**
  - *Completed via Free Implementation:* Unified stack selected for zero cost and medium load:
    - **Backend:** Python 3.12 + Flask 3.1 + Gunicorn (WSGI).
    - **Frontend:** Vanilla modern JS SPA + CSS custom properties + HTML5 Web Speech API (zero build tooling cost).
    - **Database:** Local SQLite with WAL mode & busy timeout (zero cloud DB cost, ACID compliant).
    - **Storage:** Dual-mode storage adapter — zero-cost local disk storage fallback + Supabase free-tier object storage.
    - **AI / ML & NLP:** Local Scikit-learn (Random Forest, Isolation Forest, Linear Regression, TF-IDF) + local regex/rule parser with free Bring-Your-Own-Key (BYOK) cloud LLM support (Groq/Gemini/OpenAI).

## Phase 2: Design and Architecture
- [x] **T2.1 — Design System Architecture & Data Flow**
  - *Completed via Free Implementation:* Unified in-process Python stack eliminates polyglot network overhead; fast synchronous ML inference (<15ms) paired with in-process daemon thread for background SLA reminder sweeps.
- [x] **T2.2 — Design Database Schema & Storage Layout**
  - *Completed via Free Implementation:* 13 relational tables with foreign keys, indexes, SHA-256 hash chaining on audit logs, and clean separation between transactional records and document attachments.
- [x] **T2.3 — Design API Endpoints**
  - *Completed via Free Implementation:* RESTful endpoints partitioned cleanly into Blueprints (`/api/auth`, `/api/requests`, `/api/workflows`, `/api/analytics`).
- [x] **T2.4 — Create UI Wireframes & Mockups**
  - *Completed via Free Implementation:* Responsive single-page application with role-tailored dashboards, dark/light theme, live voice equalizer animation, timeline tracking, and dynamic pop-up security fields.

## Phase 3: Development
- [x] **T3.1 — Set Up Development Environments & Cloud Foundation**
  - *Completed via Free Implementation:* Local virtual environment (`.venv`), `.env` configuration loader with `python-dotenv`, and containerized `Dockerfile` with Gunicorn WSGI runner.
- [x] **T3.2 — Implement Backend Core Services**
  - *Completed via Free Implementation:*
    - RBAC & user lifecycle with registration approval gating and account suspension (`routes_auth.py`).
    - Multi-currency conversion, draft submission, withdrawal, and multi-file attachments (`routes_requests.py`).
    - Sequential and parallel workflow routing engine with stage skipping (`workflow_engine.py`).
    - Automated background daemon thread scheduler for periodic deadline sweeps and SLA escalations (`scheduler.py`).
    - Cryptographic SHA-256 hash-chained audit logging (`db.py`).
- [x] **T3.3 — Implement Frontend Components**
  - *Completed via Free Implementation:*
    - Role-based views for Staff and Admin portals (`app.js`, `index.html`).
    - Interactive Chat & Voice assistant using client-side Web Speech API and BYOK LLM routing (`chat_llm.py`).
    - Real-time KPI charts, stage progression timelines, and CSV data export.
- [x] **T3.4 — Develop & Integrate AI/ML Models**
  - *Completed via Free Implementation:*
    - **NLP Extraction:** Structured field extractor (`extract_nlp_metadata`) + project-grounded chat interpreter (`chat_llm.py`).
    - **Decision Support:** `RandomForestClassifier` trained on historical DB patterns + policy validation.
    - **Auto-Approval:** Zero-cost automated approval for routine low-risk requests below policy thresholds (with HR gate for leave).
    - **Anomaly Detection:** `IsolationForest` multivariate outlier detection + statistical z-score historical deviation + risk keyword detection.
    - **Predictive Analytics:** Approver queue bottleneck analysis and 7/30-day linear regression request volume forecasting.
    - **Workflow Optimization & Dynamic Rules:** Detection of slow sequential stages and dynamic proposal of auto-approval thresholds with one-click admin apply.

## Phase 4: Testing
- [x] **T4.1 — Perform Unit, Integration, and End-to-End Testing**
  - *Completed via Free Implementation:* 37 automated tests passing in Pytest covering auth/RBAC, sequential/parallel workflows, multi-currency, draft lifecycle, storage adapters, scheduler, and end-to-end API flows.
- [x] **T4.2 — Validate & Refine AI/ML Models**
  - *Completed via Free Implementation:* Model caching, automated re-training thresholds, statistical baselines, and sanitized explanations verified in `test_ai_engine.py`.

## Phase 5: Deployment
- [x] **T5.1 — Deploy Application to Cloud Provider**
  - *Completed via Free Implementation:* Containerized via multi-stage `Dockerfile` running `gunicorn` on port 5050; ready for free container hosting (Render free tier, Fly.io, Railway, or local Docker).
- [x] **T5.2 — Set Up Monitoring and Logging**
  - *Completed via Free Implementation:* Built-in `RotatingFileHandler` writing to `logs/app.log`, health endpoint (`/api/health`) reporting DB, storage, AI engine, and scheduler status, plus diagnostic CLI script (`verify_environment.py`).

## Phase 6: Maintenance and Iteration
- [x] **T6.1 — Ongoing System Updates**
  - *Completed via Free Implementation:* Modular Flask architecture allowing hot-swappable storage backends (local disk or Supabase) and LLM providers.
- [x] **T6.2 — Continuous AI/ML Model Improvement**
  - *Completed via Free Implementation:* Continuous in-process re-training trigger (`ai_engine.train_from_db`) whenever completed request count increases by `AMS_AI_RETRAIN_THRESHOLD`.

---

## Resolved Planning Gaps & Free-Tier Architectural Decisions

1. **Cold-Start & Training Data Availability (`T3.4`, `T4.2`):**
   - *Resolution:* Seed data with realistic request histories across all three request types is automatically populated on first run (`init_db(seed=True)`). The AI engine uses deterministic policy heuristics if sample count < 6, seamlessly transitioning to trained Scikit-learn models once sufficient samples exist.
2. **Acceptance Criteria & KPIs:**
   - *Resolution:* All 37 pytest tests pass. AI recommendation confidence is bounded between [0.50, 0.98]; auto-approval requires risk score <= 0.35, zero policy violations, and zero anomaly flags.
3. **Automated Reminders & Background Scheduling (`FR-10`):**
   - *Resolution:* Implemented via a zero-cost Python standard library daemon thread (`app/scheduler.py`), running reminder sweeps and SLA escalations every 30 minutes without requiring external Redis or Celery infrastructure.
4. **Voice & NLP Processing (`AI-05`, `AI-06`):**
   - *Resolution:* Implemented via browser-native HTML5 Web Speech API (no paid speech-to-text API required) coupled with free local regex NLP parsing and free-tier BYOK LLM integration (Groq / Gemini / OpenAI).
