from pydantic_settings import BaseSettings, SettingsConfigDict

from functools import lru_cache


class Settings(BaseSettings):

    app_name: str
    app_version: str
    app_debug: bool
    api_prefix: str

    core_origins: list[str]

    database_url: str

    openai_api_key: str
    openai_base_url: str

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()