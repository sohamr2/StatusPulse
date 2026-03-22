from datetime import datetime
from typing import Optional

from pydantic import BaseModel


class StatusCreate(BaseModel):
    name: str
    domain: str
    status: str = "operational"
    description: Optional[str] = None
    url: Optional[str] = None
    check_interval_seconds: int = 300


class StatusUpdate(BaseModel):
    name: Optional[str] = None
    domain: Optional[str] = None
    status: Optional[str] = None
    description: Optional[str] = None
    url: Optional[str] = None
    check_interval_seconds: Optional[int] = None


class StatusResponse(BaseModel):
    id: str
    name: str
    domain: str
    status: str
    description: Optional[str] = None
    url: Optional[str] = None
    check_interval_seconds: int
    current_uptime_percent: float

    model_config = {"from_attributes": True}


class UserCreate(BaseModel):
    email: str
    password: str


class UserLogin(BaseModel):
    email: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserResponse(BaseModel):
    id: int
    email: str
    is_admin: bool

    model_config = {"from_attributes": True}


class UptimeCheckResponse(BaseModel):
    id: int
    service_id: str
    timestamp: datetime
    response_time_ms: Optional[int] = None
    is_up: bool
    status_code: Optional[int] = None

    model_config = {"from_attributes": True}


class UptimeSummaryResponse(BaseModel):
    uptime_percent: float
    total_checks: int
    successful_checks: int
    avg_response_time_ms: Optional[int] = None
    checks: list[UptimeCheckResponse]
