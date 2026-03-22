from contextlib import asynccontextmanager
from datetime import datetime, timedelta

from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlmodel import Session, select

from auth import create_access_token, get_current_user, hash_password, verify_password
from database import create_db_and_tables, get_session
from models import Status, UptimeCheck, User
from monitor import start_monitor
from schemas import (
    StatusCreate,
    StatusResponse,
    StatusUpdate,
    TokenResponse,
    UptimeCheckResponse,
    UptimeSummaryResponse,
    UserCreate,
    UserLogin,
    UserResponse,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    create_db_and_tables()
    start_monitor()
    yield


app = FastAPI(lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Auth ──────────────────────────────────────────────────────────────────────

@app.get("/auth/setup-status")
def setup_status(session: Session = Depends(get_session)):
    has_users = session.exec(select(User)).first() is not None
    return {"needs_setup": not has_users}


@app.post("/auth/register", response_model=TokenResponse)
def register(data: UserCreate, session: Session = Depends(get_session)):
    if session.exec(select(User)).first():
        raise HTTPException(status_code=403, detail="Registration disabled")
    user = User(email=data.email, hashed_password=hash_password(data.password))
    session.add(user)
    session.commit()
    session.refresh(user)
    return TokenResponse(access_token=create_access_token({"sub": str(user.id)}))


@app.post("/auth/login", response_model=TokenResponse)
def login(data: UserLogin, session: Session = Depends(get_session)):
    user = session.exec(select(User).where(User.email == data.email)).first()
    if not user or not verify_password(data.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return TokenResponse(access_token=create_access_token({"sub": str(user.id)}))


@app.get("/auth/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user


# ── Health ────────────────────────────────────────────────────────────────────

@app.get("/health")
def health_check():
    return {"status": "ok"}


# ── Statuses CRUD ─────────────────────────────────────────────────────────────

@app.post("/statuses", response_model=StatusResponse)
def create_status(
    data: StatusCreate,
    session: Session = Depends(get_session),
    _: User = Depends(get_current_user),
):
    status = Status(**data.model_dump())
    session.add(status)
    session.commit()
    session.refresh(status)
    return status


@app.get("/statuses", response_model=list[StatusResponse])
def list_statuses(session: Session = Depends(get_session)):
    return session.exec(select(Status)).all()


@app.get("/statuses/{status_id}", response_model=StatusResponse)
def get_status(status_id: str, session: Session = Depends(get_session)):
    status = session.get(Status, status_id)
    if not status:
        raise HTTPException(status_code=404, detail="Status not found")
    return status


@app.patch("/statuses/{status_id}", response_model=StatusResponse)
def update_status(
    status_id: str,
    data: StatusUpdate,
    session: Session = Depends(get_session),
    _: User = Depends(get_current_user),
):
    status = session.get(Status, status_id)
    if not status:
        raise HTTPException(status_code=404, detail="Status not found")
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(status, key, value)
    session.add(status)
    session.commit()
    session.refresh(status)
    return status


@app.delete("/statuses/{status_id}")
def delete_status(
    status_id: str,
    session: Session = Depends(get_session),
    _: User = Depends(get_current_user),
):
    status = session.get(Status, status_id)
    if not status:
        raise HTTPException(status_code=404, detail="Status not found")
    checks = session.exec(
        select(UptimeCheck).where(UptimeCheck.service_id == status_id)
    ).all()
    for c in checks:
        session.delete(c)
    session.delete(status)
    session.commit()
    return {"deleted": True}


# ── Uptime ────────────────────────────────────────────────────────────────────

@app.get("/statuses/{status_id}/uptime", response_model=UptimeSummaryResponse)
def get_uptime(
    status_id: str,
    hours: int = Query(default=24, ge=1, le=720),
    limit: int = Query(default=90, ge=1, le=500),
    session: Session = Depends(get_session),
):
    if not session.get(Status, status_id):
        raise HTTPException(status_code=404, detail="Status not found")

    since = datetime.utcnow() - timedelta(hours=hours)

    window_checks = session.exec(
        select(UptimeCheck)
        .where(UptimeCheck.service_id == status_id)
        .where(UptimeCheck.timestamp >= since)
    ).all()
    total = len(window_checks)
    successful = sum(1 for c in window_checks if c.is_up)
    times = [c.response_time_ms for c in window_checks if c.response_time_ms is not None]
    avg_rt = int(sum(times) / len(times)) if times else None

    recent_checks = session.exec(
        select(UptimeCheck)
        .where(UptimeCheck.service_id == status_id)
        .order_by(UptimeCheck.timestamp.desc())
        .limit(limit)
    ).all()
    recent_checks = list(reversed(recent_checks))

    return UptimeSummaryResponse(
        uptime_percent=round(successful / total * 100, 2) if total else 100.0,
        total_checks=total,
        successful_checks=successful,
        avg_response_time_ms=avg_rt,
        checks=[UptimeCheckResponse.model_validate(c) for c in recent_checks],
    )
