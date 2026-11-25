from fastapi import APIRouter

from app.api.routes import admin, advocates, ai, auth, documents, health, templates

api_router = APIRouter(prefix="/api/v1")
api_router.include_router(health.router)
api_router.include_router(auth.router)
api_router.include_router(templates.router)
api_router.include_router(documents.router)
api_router.include_router(ai.router)
api_router.include_router(advocates.router)
api_router.include_router(admin.router)
