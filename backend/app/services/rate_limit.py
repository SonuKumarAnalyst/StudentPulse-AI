"""Small in-process sliding-window limiter for authenticated Gemini operations."""

from collections import defaultdict, deque
from threading import Lock
from time import monotonic

from fastapi import HTTPException, status

from app.core.config import settings

_windows: dict[int, deque[float]] = defaultdict(deque)
_lock = Lock()
_WINDOW_SECONDS = 60


def check_ai_rate_limit(student_id: int) -> None:
    now = monotonic()
    with _lock:
        timestamps = _windows[student_id]
        while timestamps and now - timestamps[0] >= _WINDOW_SECONDS:
            timestamps.popleft()
        if len(timestamps) >= settings.ai_requests_per_minute:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="AI request limit reached. Please wait a minute and try again.",
                headers={"Retry-After": str(_WINDOW_SECONDS)},
            )
        timestamps.append(now)
