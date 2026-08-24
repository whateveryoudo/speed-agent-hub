from fastapi import APIRouter
from speed_agent.api.routes.health import router as health_router
from speed_agent.agents.router import router as agents_router
from speed_agent.conversations.router import router as conversations_router

router = APIRouter()

router.include_router(health_router)
router.include_router(agents_router)
router.include_router(conversations_router)