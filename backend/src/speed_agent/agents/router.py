from fastapi import APIRouter, Depends, status
from speed_agent.agents.service import AgentService
from speed_agent.agents.schemas import AgentCreate, AgentUpdate, AgentResponse
from sqlalchemy.ext.asyncio import AsyncSession
from speed_agent.agents.service import AgentService
from speed_agent.core.db import get_db
import uuid

router = APIRouter(prefix="/agents", tags=["agents"])


@router.post("", response_model=AgentResponse, status_code=status.HTTP_201_CREATED)
async def create_agent(data: AgentCreate, db: AsyncSession = Depends(get_db)):
    agent_service = AgentService(db)
    return await agent_service.create_agent(data=data)


@router.get("/{agent_id}", response_model=AgentResponse)
async def get_agent(agent_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    agent_service = AgentService(db)
    return await agent_service.get_agent(agent_id=agent_id)


@router.get("", response_model=list[AgentResponse])
async def list_agents(db: AsyncSession = Depends(get_db)):
    agent_service = AgentService(db)
    return await agent_service.list_agents()


@router.patch("/{agent_id}", response_model=AgentResponse)
async def update_agent(
    agent_id: uuid.UUID, data: AgentUpdate, db: AsyncSession = Depends(get_db)
):
    agent_service = AgentService(db)
    return await agent_service.update_agent(agent_id=agent_id, data=data)


@router.delete("/{agent_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_agent(agent_id: uuid.UUID, db: AsyncSession = Depends(get_db)) -> None:
    agent_service = AgentService(db)
    await agent_service.delete_agent(agent_id=agent_id)
