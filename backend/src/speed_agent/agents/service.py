from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException, status
from speed_agent.agents.schemas import AgentCreate, AgentUpdate
from speed_agent.agents.models import Agent
from speed_agent.agents.repository import AgentRepository
import uuid


class AgentService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.repository = AgentRepository(db)

    async def create_agent(self, data: AgentCreate) -> Agent:
        if await self.repository.get_by_name(data.name):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Agent name already exists",
            )
        agent = Agent(**data.model_dump())
        created = await self.repository.create(agent)
        await self.db.commit()
        await self.db.refresh(created)
        return created

    async def get_agent(self, agent_id: uuid.UUID) -> Agent:
        agent = await self.repository.get(agent_id)
        if agent is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Agent not found"
            )
        return agent

    async def list_agents(self) -> list[Agent]:
        return await self.repository.list()

    async def delete_agent(self, agent_id: uuid.UUID) -> None:
        agent = await self.get_agent(agent_id)
        await self.repository.delete(agent)
        await self.db.commit()

    async def update_agent(self, agent_id: uuid.UUID, data: AgentUpdate) -> Agent:
        agent = await self.get_agent(agent_id)
        payload = data.model_dump(exclude_unset=True)

        if "name" in payload:
            existing = await self.repository.get_by_name(payload["name"])
            if existing and existing.id != agent_id:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Agent name already exists",
                )
        for key, value in payload.items():
            setattr(agent, key, value)
        await self.db.commit()
        await self.db.refresh(agent)
        return agent
