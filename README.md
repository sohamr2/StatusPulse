# StatusPulse

A self-hosted status and uptime monitoring page. Track your services, get automatic uptime checks, and share a public status page with your users.

## Features

- **Public status page** — shows all services with current status and 90-check uptime history bar
- **Uptime monitoring** — automatically pings service URLs every 60 seconds and records response time + status code
- **Auto status updates** — service status changes to `outage`, `degraded`, or `operational` based on recent check results
- **Service detail page** — response time line chart (Recharts), 24h/7d/30d uptime stats, recent checks table
- **Admin panel** — add, edit, and delete services; protected by JWT authentication
- **First-run setup** — visit `/setup` to create the initial admin account; registration is locked after that

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | FastAPI, SQLModel, PostgreSQL |
| Background tasks | asyncio + httpx |
| Auth | JWT (python-jose) + bcrypt (passlib) |
| Frontend | React 18, Vite, Tailwind CSS |
| Charts | Recharts |
| Icons | Lucide React |

## Project Structure

```
StatusPulse/
├── backend/
│   ├── main.py          # FastAPI app, all routes
│   ├── models.py        # SQLModel models (Status, UptimeCheck, User)
│   ├── schemas.py       # Pydantic request/response schemas
│   ├── database.py      # Engine, session, create_db_and_tables
│   ├── auth.py          # JWT + bcrypt utilities, get_current_user dependency
│   ├── monitor.py       # Background uptime monitoring loop
│   ├── config.py        # pydantic-settings (reads .env)
│   └── requirements.txt
└── frontend/
    └── src/
        ├── api.js                    # Fetch wrapper with auth headers
        ├── context/AuthContext.jsx   # Auth state, login/logout/register
        ├── pages/
        │   ├── StatusPage.jsx        # Public status page (/)
        │   ├── ServiceDetailPage.jsx # Service detail (/status/:id)
        │   ├── AdminPage.jsx         # Admin panel (/admin)
        │   ├── LoginPage.jsx         # Login (/login)
        │   └── SetupPage.jsx         # First-run setup (/setup)
        └── components/
            ├── StatusBadge.jsx       # Pill badge with colored dot
            ├── UptimeBar.jsx         # 90-block uptime history bar
            ├── ServiceForm.jsx       # Add/edit service form
            └── EditModal.jsx         # Edit modal wrapper
```

## Getting Started

### Prerequisites

- Python 3.12+
- Node.js 18+
- PostgreSQL (or Docker)

### 1. Start PostgreSQL

```bash
docker run -d --name statuspulse-db \
  -e POSTGRES_USER=statuspulse \
  -e POSTGRES_PASSWORD=statuspulse \
  -e POSTGRES_DB=statuspulse \
  -p 5432:5432 postgres:16-alpine
```

### 2. Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate       # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

Create `backend/.env`:

```env
DATABASE_URL=postgresql://statuspulse:statuspulse@localhost:5432/statuspulse
SECRET_KEY=change-this-to-a-long-random-string
```

Start the server:

```bash
uvicorn main:app --reload
```

The API runs at `http://localhost:8000`. Tables are created automatically on first start.

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

The app runs at `http://localhost:5173`.

### 4. First-run setup

1. Visit `http://localhost:5173/admin` — you'll be redirected to `/setup`
2. Create your admin account
3. Add services with a monitor URL (e.g. `https://httpstat.us/200`)
4. Wait 60 seconds for the first uptime check to run

## API Overview

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/health` | — | Health check |
| GET | `/statuses` | — | List all services |
| POST | `/statuses` | Required | Create service |
| PATCH | `/statuses/{id}` | Required | Update service |
| DELETE | `/statuses/{id}` | Required | Delete service |
| GET | `/statuses/{id}/uptime` | — | Uptime summary + check history |
| POST | `/auth/register` | — | Create first admin (disabled after) |
| POST | `/auth/login` | — | Get JWT token |
| GET | `/auth/me` | Required | Current user info |
| GET | `/auth/setup-status` | — | Check if setup is needed |

## Status Values

| Value | Meaning |
|---|---|
| `operational` | Last 3 checks all passed |
| `degraded` | Mixed results in last 3 checks |
| `outage` | Last 3 checks all failed |
| `maintenance` | Manually set |
