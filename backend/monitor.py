"""Background uptime monitoring task."""
import asyncio
import logging
from datetime import datetime, timedelta

import httpx
from sqlmodel import Session, select

from database import engine
from models import Status, UptimeCheck

logger = logging.getLogger(__name__)

MONITOR_INTERVAL = 60  # seconds between full scan loops


async def _ping(service: Status) -> UptimeCheck:
    """HTTP GET the service URL and return an UptimeCheck record."""
    start = datetime.utcnow()
    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(
                service.url, timeout=10.0, follow_redirects=True
            )
        elapsed = int((datetime.utcnow() - start).total_seconds() * 1000)
        is_up = response.status_code < 500
        return UptimeCheck(
            service_id=service.id,
            response_time_ms=elapsed,
            is_up=is_up,
            status_code=response.status_code,
        )
    except Exception as exc:
        logger.warning("Ping failed for %s (%s): %s", service.name, service.url, exc)
        return UptimeCheck(
            service_id=service.id,
            response_time_ms=None,
            is_up=False,
            status_code=None,
        )


def _update_service(session: Session, service_id: str, new_check: UptimeCheck) -> None:
    """Recompute status and uptime_percent from recent checks."""
    service = session.get(Status, service_id)
    if not service:
        return

    # Determine new status from last 3 results (including the new check)
    recent = session.exec(
        select(UptimeCheck)
        .where(UptimeCheck.service_id == service_id)
        .order_by(UptimeCheck.timestamp.desc())
        .limit(2)
    ).all()
    results = [new_check.is_up] + [c.is_up for c in recent]
    last3 = results[:3]

    if all(not r for r in last3):
        service.status = "outage"
    elif all(r for r in last3):
        service.status = "operational"
    else:
        service.status = "degraded"

    # Recalculate uptime % from last 24 h
    since = datetime.utcnow() - timedelta(hours=24)
    day_checks = session.exec(
        select(UptimeCheck)
        .where(UptimeCheck.service_id == service_id)
        .where(UptimeCheck.timestamp >= since)
    ).all()
    # Include the new check (not yet committed)
    all_results = list(day_checks) + [new_check]
    total = len(all_results)
    if total:
        service.current_uptime_percent = round(
            sum(1 for c in all_results if c.is_up) / total * 100, 2
        )

    session.add(service)


async def _monitor_loop() -> None:
    """Run forever: ping every service that has a URL, once per MONITOR_INTERVAL."""
    while True:
        try:
            with Session(engine) as session:
                services = session.exec(
                    select(Status).where(Status.url.is_not(None))
                ).all()

            for service in services:
                try:
                    check = await _ping(service)
                    with Session(engine) as session:
                        session.add(check)
                        _update_service(session, service.id, check)
                        session.commit()
                except Exception as exc:
                    logger.error("Error processing %s: %s", service.name, exc)

        except Exception as exc:
            logger.error("Monitor loop error: %s", exc)

        await asyncio.sleep(MONITOR_INTERVAL)


def start_monitor() -> None:
    """Schedule the monitor loop as an asyncio background task."""
    asyncio.create_task(_monitor_loop())
