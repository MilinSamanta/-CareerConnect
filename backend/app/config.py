from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import List
from pathlib import Path

# Base directories
BACKEND_DIR = Path(__file__).resolve().parent.parent
UPLOAD_DIR = BACKEND_DIR / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

SQLITE_PATH = (BACKEND_DIR / "careerconnect_dev.db").as_posix()

class Settings(BaseSettings):
    # Application Info
    APP_NAME: str = "CareerConnect API"
    VERSION: str = "0.1.0"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True
    API_PREFIX: str = "/api"

    # Security & JWT
    SECRET_KEY: str = "careerconnect_super_secret_jwt_key_dev_2026"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours

    # Database Configuration (PostgreSQL with SQLite local fallback support)
    DATABASE_URL: str = "postgresql+psycopg2://postgres:postgres@localhost:5432/careerconnect_db"
    SQLITE_FALLBACK_URL: str = f"sqlite:///{SQLITE_PATH}"

    # CORS
    ALLOWED_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
    ]

    # File Uploads
    UPLOAD_PATH: str = str(UPLOAD_DIR)
    MAX_UPLOAD_SIZE_MB: int = 5

    model_config = SettingsConfigDict(
        env_file=str(BACKEND_DIR / ".env"),
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore"
    )

settings = Settings()
