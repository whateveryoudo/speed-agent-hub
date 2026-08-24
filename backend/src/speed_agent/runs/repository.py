from sqlalchemy.ext.asyncio import AsyncSession
from speed_agent.runs.models import AgentRun
import uuid

class RunRepository:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def create(self, run: AgentRun) -> AgentRun:
        self.db.add(run)
        await self.db.commit()
        await self.db.refresh(run)
        return run

    async def get(self, run_id: uuid.UUID) -> AgentRun | None:
        return await self.db.get(AgentRun, run_id)
