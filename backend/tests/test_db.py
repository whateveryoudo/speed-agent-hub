import pytest
from sqlalchemy import text
from speed_agent.core.db import SessionLocal
@pytest.mark.asyncio
async def test_select_one():
    async with SessionLocal() as session:
        result = await session.execute(text("SELECT 1"))
        assert result.scalar_one() == 1