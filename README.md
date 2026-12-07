# OpenBookSpot

A free, open book store — browse a large Open Library catalogue, manage a personal
library and favourites, read community reviews, and chat with an AI book concierge.

- **Backend:** FastAPI (async), SQLAlchemy 2.0, Neon Postgres, JWT auth, Google OAuth, SlowAPI rate limiting.
- **Frontend:** Angular 21 (standalone components + signals), NgRx, Tailwind.

---

## Repository layout

```
backend/    FastAPI service (API, auth, admin, AI)
frontend/   Angular single-page application
.github/    CI workflows
```

---

## Personal reading features

Authenticated readers can use:

- **Personal library:** `want to read`, `reading`, and `finished` shelves with page progress.
- **AI concierge:** a draggable floating assistant available across the app, plus a full conversational discovery workspace. It knows OpenBookSpot features and books, can answer general questions, and gently points unrelated follow-up questions back to reading or the app.
- **Personalized recommendations:** transparent suggestions based on library, favorites, ratings, authors, and subjects.
- **Reading goals:** annual book targets with completion and page analytics.
- **Custom collections:** private, named shelves with color coding and book membership.

The feature schema is additive. After backing up the target database, apply the
idempotent migration once before deploying the new backend:

```powershell
cd backend
python migrate_personal_reading_features.py
```

The migration can be rerun safely; it does not remove catalogue or user data.

---

## Administrator dashboard

Admins can open `/admin` to view application totals and manage registered accounts. The
dashboard includes:

- live user, catalogue, library, review, favorite, and shelf counts;
- paginated user search and role/account-state filters;
- per-user activity counts derived from existing feature tables;
- role changes and reversible disable/re-enable controls.

Every admin endpoint requires the current database role to be `admin`. The frontend route
and profile-menu link are also restricted to admins, but the backend remains the security
boundary. Disabled users cannot sign in or use existing bearer tokens.

The dashboard does not create an audit log, dashboard snapshot, or per-action event table.
It adds only one boolean account-state column. Apply its idempotent migration once before
deploying the corresponding backend:

```powershell
cd backend
python migrate_admin_dashboard.py
```

Existing accounts are marked active. The application prevents admins from disabling
themselves, disabling/demoting the configured bootstrap admin, or removing the last active
administrator.

---

## Prerequisites

- Python 3.12+
- Node.js 20+
- A Postgres database (e.g. a free Neon project)

---

## Backend — local development

```powershell
cd backend
python -m venv venv
venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt      # runtime + test/lint tooling
copy .env.example .env                    # then fill in real values
python run.py
```

API docs are served at `http://localhost:8000/docs`. Set `BACKEND_PORT` before
running `run.py` to override the local port; update `frontend/proxy.conf.json` to match.

### Quality gates

```powershell
ruff check .        # lint + import order
pytest              # unit & smoke tests
```

---

## Frontend — local development

```powershell
cd frontend
npm ci
npm start           # http://localhost:4200; /api is proxied to http://127.0.0.1:8000
```

During local development, Angular proxies `/api` to FastAPI on port 8000 using
[`frontend/proxy.conf.json`](frontend/proxy.conf.json). Keep the backend running in a
separate terminal. Before a **production** build, set the API URL and Google client id in
[`frontend/src/environments/environment.ts`](frontend/src/environments/environment.ts) when
the deployment does not reverse-proxy `/api` to the backend:

```powershell
npm run build       # outputs dist/
```

---

## Configuration

All backend settings come from environment variables (see
[`backend/.env.example`](backend/.env.example)). Key values:

| Variable | Purpose | Production requirement |
| --- | --- | --- |
| `ENVIRONMENT` | `development` \| `staging` \| `production` | Set to `production` |
| `DATABASE_URL` | Postgres connection string | Required |
| `JWT_SECRET_KEY` | Signs access tokens | **Strong random value, ≥ 32 chars** |
| `CORS_ORIGINS` | Comma-separated allowed origins | Real frontend origin(s) only |
| `GOOGLE_CLIENT_ID` | Verifies Google ID tokens | Required for Google sign-in |
| `FIRST_ADMIN_EMAIL` | Email auto-promoted to admin | Optional |
| `AI_API_KEY` / `AI_BASE_URL` / `AI_MODEL` | OpenAI-compatible AI concierge provider | Optional; without a key the chat UI remains available but cannot produce live AI answers |
| `RATE_LIMIT_ENABLED` | Toggle rate limiting | `true` |
| `RATE_LIMIT_DEFAULT` | Global per-IP limit | e.g. `300/minute` |
| `RATE_LIMIT_STORAGE_URI` | Shared limiter store | `redis://…` for multi-instance |

> On startup in `production`, the app **fails fast** if `DATABASE_URL` is missing or
> `JWT_SECRET_KEY` is weak/default — preventing insecure deployments.

Generate a strong secret:

```powershell
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

---

## Docker (backend)

```powershell
cd backend
docker build -t openbookspot-api .
docker run --rm -p 8000:8000 --env-file .env openbookspot-api
```

The image runs as a non-root user and includes a container healthcheck against
`/api/v1/health`. When running behind a reverse proxy / load balancer, set
`FORWARDED_ALLOW_IPS` to the proxy address so client IPs (and therefore rate
limits) are attributed correctly.

---

## Observability & security

- **Correlation IDs:** every response carries an `X-Request-ID` (accepted from the
  caller or generated) that is attached to all log lines for end-to-end tracing.
- **Structured logging** to stdout (container-friendly).
- **Security headers** on every response (`X-Content-Type-Options`, `X-Frame-Options`,
  `Referrer-Policy`, `Permissions-Policy`, `COOP`; HSTS in production).
- **Rate limiting** on auth endpoints (brute-force protection) and a global default.
- **Auth:** bcrypt password hashing, short-lived JWTs, timing-safe login, server-side
  Google ID-token verification.
- **Unhandled errors** are logged with the request id and returned as a safe JSON
  envelope that never leaks internals in production.

---

## Continuous integration

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs on every push / PR:

- **Backend:** `ruff check` + `pytest`
- **Frontend:** `npm ci` + `npm run build`

---

## Recommended next steps

- **Database migrations:** adopt Alembic instead of `create_all` for versioned,
  reviewable schema changes.
- **Runtime API URL for the frontend** (e.g. inject config at container start) so a
  single build can target multiple environments.
- **Frontend unit/e2e tests** and **refresh-token rotation** for longer sessions.
- **Centralised log aggregation / metrics** (the correlation id is already in place).
