# LexPK — Legal Document Generator & AI Lawyer Assistant for Pakistan

LexPK is a bilingual (English LTR & Urdu RTL) legal-tech platform built for Pakistani individuals, startups, and advocates. It combines a data-driven legal template engine, DOCX/PDF export with Nastaliq Urdu shaping, and a statute-grounded AI Lawyer powered exclusively by the **Groq API**.

> **Legal Disclaimer:** LexPK provides document drafts and general legal information only. It is not a law firm and does not provide legal advice. All generated templates and AI outputs should be reviewed by a licensed Pakistani advocate before execution or filing.

---

## Architecture

- **Backend (`backend/`)**: Python 3.12, FastAPI, SQLAlchemy 2.0 (async), Alembic, PostgreSQL (with SQLite async fallback for local tests), Pydantic v2, Argon2 password hashing (`argon2-cffi`), JWT access tokens + rotating refresh tokens.
- **Document Exports**: `python-docx` (with `w:bidi` RTL support) for `.docx`; `WeasyPrint` + `Noto Nastaliq Urdu` for `.pdf`.
- **AI Integration (Groq Only)**: Uses `openai.AsyncOpenAI` pointed at `https://api.groq.com/openai/v1` with timeouts, exponential backoff on `429`/`5xx`, token caps, SSE streaming, curated Pakistani statute retrieval (`Contract Act 1872`, `Transfer of Property Act 1882`, `Specific Relief Act 1877`, `Stamp Act 1899`, `Registration Act 1908`, `Companies Act 2017`, `Punjab Rented Premises Act 2009`, `Sindh Rented Premises Ordinance 1979`), and full `AiUsageLog` auditing.
- **Frontend (`frontend/`)**: React 18, TypeScript, Vite, Tailwind CSS, Radix UI primitives, TanStack Query, React Router, `react-i18next` (EN/UR + automatic `dir="rtl"`).

---

## Setup & Running

### 1. Environment Variables

Copy `.env.example` to `.env` and set your `SECRET_KEY` and `GROQ_API_KEY`:

```bash
cp .env.example .env
```

Key variables:
- `GROQ_API_KEY`: Your Groq API key (backend-only; never exposed to the browser).
- `GROQ_MODEL`: Default `llama-3.3-70b-versatile`. Change this env var to switch Groq models without code changes.
- `DATABASE_URL` / `SYNC_DATABASE_URL`: PostgreSQL connection strings.

### 2. Run with Docker Compose (Linux & Windows)

```bash
docker compose up --build -d
docker compose exec api alembic upgrade head
docker compose exec api python -m app.seed
```

- Frontend: `http://localhost:5173`
- Backend API & OpenAPI Docs: `http://localhost:8000/docs`

### 3. Local Development Without Docker

**Linux / macOS:**
```bash
python3.12 -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements.txt
cd backend && alembic upgrade head && python -m app.seed
uvicorn app.main:app --reload
```

**Windows (PowerShell):**
```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r backend\requirements.txt
cd backend
python -m app.seed
uvicorn app.main:app --reload
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

*(Note: On Windows, WeasyPrint requires GTK/Pango system libraries for PDF rendering; running via Docker Compose on Linux provides full Pango + Noto Nastaliq Urdu PDF rendering out of the box.)*

---

## Seeded Demo Accounts

| Role | Email | Password |
|---|---|---|
| Admin | `admin@lexpk.pk` | `AdminPass123!` |
| Advocate | `lawyer@lexpk.pk` | `LawyerPass123!` |
| Individual | `user@lexpk.pk` | `UserPass123!` |

---

## How to Add a New Template

1. Create a JSON file in `backend/app/data/templates/` (e.g., `15_affidavit.json`) following the schema of existing templates (`slug`, `category`, `title_en`, `title_ur`, `steps`, `fields`, `stamp_duty_reminder_en`, `stamp_duty_reminder_ur`, `preamble_en`, `preamble_ur`, `clauses`).
2. Restart the API (or call `GET /api/v1/templates`); new JSON templates are automatically synced into `document_templates`.
3. Optionally manage publish status and version bumps from `/app/admin`.

---

## Testing & Quality Checks

**Backend:**
```bash
cd backend
pytest -v
ruff check app tests
mypy app
```

**Frontend:**
```bash
cd frontend
npm run typecheck
npm run lint
npm test
npm run test:e2e
```
