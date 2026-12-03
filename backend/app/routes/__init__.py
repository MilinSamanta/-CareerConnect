from fastapi import APIRouter
from app.routes.health import router as health_router
from app.routes.auth import router as auth_router
from app.routes.students import router as students_router
from app.routes.resumes import router as resumes_router
from app.routes.jobs import router as jobs_router
from app.routes.matching import router as matching_router
from app.routes.learning_progress import router as learning_progress_router
from app.routes.applications import router as applications_router
from app.routes.admin import router as admin_router

api_router = APIRouter()

api_router.include_router(health_router)
api_router.include_router(auth_router)
api_router.include_router(students_router)
api_router.include_router(resumes_router)
api_router.include_router(jobs_router)
api_router.include_router(matching_router)
api_router.include_router(learning_progress_router)
api_router.include_router(applications_router)
api_router.include_router(admin_router)
