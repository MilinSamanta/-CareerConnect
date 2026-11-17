from fastapi import APIRouter, status
from datetime import datetime, timezone
from app.config import settings
from app.database import check_db_health
from app.schemas.health import HealthResponse

router = APIRouter(tags=["Health"])

@router.get("/health", response_model=HealthResponse, status_code=status.HTTP_200_OK)
def get_health():
    """
    Health check endpoint to verify backend operational readiness
    and database connectivity.
    """
    db_check = check_db_health()
    db_summary = f"{db_check['dialect'].upper()} - {db_check['info']}"
    
    return HealthResponse(
        status="ok",
        app_name=settings.APP_NAME,
        version=settings.VERSION,
        environment=settings.ENVIRONMENT,
        database=db_summary,
        timestamp=datetime.now(timezone.utc),
    )
