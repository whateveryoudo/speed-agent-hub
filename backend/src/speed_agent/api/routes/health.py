from fastapi import APIRouter
from speed_agent.core.config import settings
from typing import Any

router = APIRouter(prefix="/health", tags=["health"])


@router.get("")
def health() -> dict[str, Any]:
    return {
        "status": "ok",
        "app_name": settings.app_name,
        "app_version": settings.app_version,
        "debug": settings.app_debug,
        "api_prefix": settings.api_prefix,
        "core_origins": settings.core_origins,
    }
