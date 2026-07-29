from fastapi import APIRouter
from speed_agent.api.routes.health import router as health_router

router = APIRouter()

router.include_router(health_router)
