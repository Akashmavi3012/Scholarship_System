"""API v1 router aggregation."""

from fastapi import APIRouter

from app.api.v1 import auth, models, predictions, quotas, ranking, statistics, students

api_router = APIRouter(prefix="/api/v1")
api_router.include_router(auth.router)
api_router.include_router(students.router)
api_router.include_router(predictions.router)
api_router.include_router(models.router)
api_router.include_router(quotas.router)
api_router.include_router(ranking.router)
api_router.include_router(statistics.router)
