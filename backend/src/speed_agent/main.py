from fastapi import FastAPI

from speed_agent.api.router import router
from fastapi.middleware.cors import CORSMiddleware
from speed_agent.core.config import settings
from speed_agent.core.db import dispose_engine
from contextlib import asynccontextmanager


@asynccontextmanager
async def lifespan(app: FastAPI):
    yield
    await dispose_engine()


def create_app() -> FastAPI:
    application = FastAPI(
        title=settings.app_name,
        lifespan=lifespan,
        version=settings.app_version,
        debug=settings.app_debug,
        openapi_url=f"{settings.api_prefix}/openapi.json",
        docs_url="/api/docs",
        redoc_url="/api/redoc",
        swagger_ui_parameters={
            "persistAuthorization": True,
        },
    )
    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.core_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    application.include_router(router, prefix=settings.api_prefix)
    return application


app = create_app()


def main() -> None:
    import uvicorn

    uvicorn.run("speed_agent.main:app", host="0.0.0.0", port=8000, reload=True)


if __name__ == "__main__":
    main()
