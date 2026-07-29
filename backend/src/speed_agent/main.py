from fastapi import FastAPI

from speed_agent.api.router import router
from fastapi.middleware.cors import CORSMiddleware
from speed_agent.core.config import settings


def create_app() -> FastAPI:
    application = FastAPI(
        title=settings.app_name, version=settings.app_version, debug=settings.debug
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

if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=8000)
