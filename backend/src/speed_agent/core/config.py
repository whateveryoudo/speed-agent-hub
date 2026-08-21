from pydantic_settings import BaseSettings, SettingsConfigDict

from functools import lru_cache


class Settings(BaseSettings):

    app_name: str = "Speed Agent API"
    app_version: str = "0.1.0"
    app_debug: bool = False
    api_prefix: str = "/api/v1"

    core_origins: list[str] = ["http://localhost:3000"]

    database_url: str = "postgresql://speed:speed@localhost:5432/speed_agent"

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()