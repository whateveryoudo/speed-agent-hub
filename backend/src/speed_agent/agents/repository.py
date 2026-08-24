from sqlalchemy.ext.asyncio import AsyncSession
from speed_agent.agents.schemas import AgentCreate
from speed_agent.agents.models import Agent
from sqlalchemy import select
import uuid


class AgentRepository:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def create(self, agent: AgentCreate) -> Agent:
        self.db.add(agent)
        await self.db.flush()
        await self.db.refresh(agent)
        return agent

    async def get(self, agent_id: uuid.UUID) -> Agent:
        return await self.db.get(Agent, agent_id)

    async def list(self) -> list[Agent]:
        result = await self.db.execute(select(Agent).order_by(Agent.created_at.desc()))
        return list(result.scalars().all())

    async def delete(self, agent: Agent) -> None:
        await self.db.delete(agent)
    async def get_by_name(self, name: str) -> Agent:
        result = await self.db.execute(select(Agent).where(Agent.name == name))
        return result.scalar_one_or_none()


        
