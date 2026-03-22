import uuid
from datetime import datetime
from typing import Optional

from sqlmodel import Field, SQLModel


class Status(SQLModel, table=True):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()), primary_key=True)
    name: str
    status: str = "operational"
    domain: str
    description: Optional[str] = None
    url: Optional[str] = None
    check_interval_seconds: int = 300
    current_uptime_percent: float = 100.0


class User(SQLModel, table=True):
    __tablename__ = "users"

    id: Optional[int] = Field(default=None, primary_key=True)
    email: str = Field(unique=True, index=True)
    hashed_password: str
    is_admin: bool = True
    created_at: datetime = Field(default_factory=datetime.utcnow)


class UptimeCheck(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    service_id: str = Field(foreign_key="status.id", index=True)
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    response_time_ms: Optional[int] = None
    is_up: bool
    status_code: Optional[int] = None
