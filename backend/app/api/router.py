from fastapi import APIRouter

from app.api.routes import auth, documents, health, templates

api_router = APIRouter(prefix="/api/v1")
api_router.include_router(health.router)
api_router.include_router(auth.router)
api_router.include_router(templates.router)
api_router.include_router(documents.router)
