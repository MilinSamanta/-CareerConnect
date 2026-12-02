from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import List
from pathlib import Path

# Base directories
BACKEND_DIR = Path(__file__).resolve().parent.parent
UPLOAD_DIR = BACKEND_DIR / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

SQLITE_PATH = (BACKEND_DIR / "careerconnect_dev.db").as_posix()


def normalize_database_url(raw_url: str) -> str:
    """
    Validate and normalize DATABASE_URL without altering credentials, host,
    or Neon SSL query parameters (e.g. ?sslmode=require).
    """
    url = raw_url.strip()
    if "://" not in url:
        raise ValueError("DATABASE_URL must be a valid SQLAlchemy connection URL.")

    scheme, rest = url.split("://", 1)
    lower_scheme = scheme.lower()

    if lower_scheme in {"postgresql+psycopyg2", "postgresql+psycopy2", "postgres+psycopyg2", "postgres+psycopy2"}:
        raise ValueError(
            f"Invalid PostgreSQL SQLAlchemy dialect '{scheme}://'. "
            "Use 'postgresql+psycopg2://' (note: psycopg2, not psycopyg2)."
        )

    if lower_scheme in {"postgres", "postgresql"}:
        return f"postgresql+psycopg2://{rest}"

    if lower_scheme == "postgresql+psycopg2" or lower_scheme.startswith("sqlite"):
        return f"{lower_scheme}://{rest}" if lower_scheme != scheme else url

    return url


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

    # Database Configuration (PostgreSQL primary; SQLite fallback only in development)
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

    @field_validator("DATABASE_URL", mode="before")
    @classmethod
    def validate_database_url(cls, value: str) -> str:
        if not isinstance(value, str):
            raise ValueError("DATABASE_URL must be a string.")
        return normalize_database_url(value)

    @property
    def is_development(self) -> bool:
        return self.ENVIRONMENT.strip().lower() in {"development", "dev", "local", "test"}

    model_config = SettingsConfigDict(
        env_file=str(BACKEND_DIR / ".env"),
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore"
    )


settings = Settings()
