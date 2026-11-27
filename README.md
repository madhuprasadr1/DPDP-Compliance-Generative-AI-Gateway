# Privacy Gateway AI — Unified Enterprise DPDP Control Plane (`mine_arena`)

**MINEARENA 1.0 | PS-02: DPDP-Ready Privacy Gateway for Enterprise LLMs**

`mine_arena` is the consolidated, hardened implementation synthesized from a line-by-line engineering audit of `minearena` (FastAPI + PostgreSQL + Redis + Presidio) and `minearena2` (Node/React dark control-plane studio).

Pipeline:
```text
DETECT -> CLASSIFY -> MASK -> VERIFY -> FORWARD -> INSPECT -> RESTORE -> AUDIT
```

## What Was Unified & Improved

| Capability | Source / Origin | Enhancement in `mine_arena` |
|---|---|---|
| **Detection Engine** | `minearena` | Presidio + spaCy NER + mathematical validators (Aadhaar Verhoeff, GSTIN Mod-36, PAN 4th-char entity code, Luhn) + Hinglish/contextual Indian recognizers + context-aware labeled malformed Aadhaar fallback |
| **Vault & Cryptography** | `minearena` + `minearena2` UI | Real `AESGCM` (AES-256-GCM) with 96-bit `os.urandom(12)` nonces and `(org_id, request_id)` AAD stored in Redis TTL vault (plus non-PII `vault_metadata` inspector proof for UI) |
| **Tokenization Modes** | `minearena2` + `minearena` collision safety | 3 modes: `cryptographic_random` (`<AADHAAR_7K2P9X>`), `typed_sequential` (`<AADHAAR_1>`), and `format_preserving` (`9999-0001-XXXX`, `ZZZPK9901Z`, etc.), all collision-checked against source text |
| **Security Gate & Transport** | `minearena` + `minearena2` checks UX | Independent fail-closed `PASS`/`FAIL`/`UNKNOWN` Outbound Security Gate returning itemized `checks`, issuing HMAC-SHA256 `SecurityGateTicket` verified by `LLMOrchestrationEngine` |
| **LLM Orchestration & Fallback** | `minearena` + `minearena2` | Live Google Gemini Interactions API (`store=False`, transient model failover) + OpenAI Chat Completions + policy-gated `local_slm` (`local-slm-indic-v1`) + non-prod outage simulation |
| **Restoration & Response Inspection** | Both | Multi-mode re-insertion across all 3 placeholder formats, forged-token blocking (`[UNVERIFIED_TOKEN_BLOCKED]`), post-restoration generated-PII scan, RBAC-gated `POST /api/v1/restore` |
| **Auth, Governance & Audit** | `minearena` + `minearena2` Matrix | Real JWT + bcrypt RBAC (`admin`, `privacy_officer`, `loan_underwriter`, `analyst`, `auditor`, `support_agent`), interactive Role Restoration Matrix + Policy CRUD, zero-raw-PII PostgreSQL audit + JSON/CSV export |
| **Frontend Control Plane** | `minearena2` + `minearena` API | Dark cybersecurity studio with 4 workspaces: Gateway Studio (judge scenarios, inline `<mark>` PII highlights, vault ciphertext drawer), Command Center, Benchmark Lab (50 Docs corpus & live runner), Governance & Audit |

## Quick Start (Local Development, No Docker Required)

### 1. Backend (FastAPI + SQLite + `memory://` Vault)
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python -m spacy download en_core_web_sm

$env:DATABASE_URL="sqlite+pysqlite:///./privacy_gateway.db"
$env:REDIS_URL="memory://"
$env:ENVIRONMENT="development"
$env:JWT_SECRET="dev-jwt-secret-change-in-production-32bytes"
$env:MAPPING_ENCRYPTION_KEY="ZGV2LWF1ZGl0LWtleS0zMi1ieXRlcy1sb25nLTEyMzQ="
uvicorn app.main:app --reload --port 8000
```

### 2. Frontend (React + Vite + Tailwind v4)
```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Demo credentials are available via both the login screen and the header's Quick Role Switcher (which authenticates via `POST /api/v1/auth/login` to issue a real JWT):
- `admin@bharatfin.in` / `Admin@2026!` (`admin`)
- `privacy@bharatfin.in` / `Privacy@2026!` (`privacy_officer`)
- `underwriter@bharatfin.in` / `Underwriter@2026!` (`loan_underwriter`)
- `analyst@bharatfin.in` / `Analyst@2026!` (`analyst`)
- `support@bharatfin.in` / `Support@2026!` (`support_agent`)
- `auditor@bharatfin.in` / `Auditor@2026!` (`auditor`)

## Docker Compose (PostgreSQL + Redis + Backend + Nginx Frontend)
```bash
cp .env.example .env
docker compose up --build -d
```
<img width="1920" height="1555" alt="Screenshot 2026-11-13 121308" src="https://github.com/user-attachments/assets/adac49cb-bce6-43b4-863c-8bd0320308d9" />

<img width="1920" height="2025" alt="Screenshot 2026-11-13 121034" src="https://github.com/user-attachments/assets/538f97b1-ec7c-4544-9abc-900d74bc61ac" />
