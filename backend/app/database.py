import logging
from typing import Tuple
from sqlalchemy import create_engine, text
from sqlalchemy.engine import Engine
from sqlalchemy.orm import declarative_base, sessionmaker
from app.config import settings

logger = logging.getLogger(__name__)


def _postgres_connect_args(database_url: str, is_development: bool) -> dict:
    """
    Build PostgreSQL connect_args without overriding any SSL parameters
    already supplied in DATABASE_URL (such as ?sslmode=require for Neon).
    """
    is_local = "@localhost" in database_url or "@127.0.0.1" in database_url
    timeout = 2 if (is_development and is_local) else 10
    return {"connect_timeout": timeout}


def build_engine(
    database_url: str,
    is_development: bool,
    sqlite_fallback_url: str,
) -> Tuple[Engine, str]:
    """
    Initialize the SQLAlchemy engine.
    - Uses PostgreSQL (psycopg2) and preserves all URL/SSL parameters.
    - Falls back to local SQLite ONLY when is_development is True.
    - In production (or non-development environments), raises on failure
      instead of silently falling back to SQLite.
    """
    if database_url.startswith("sqlite"):
        if not is_development:
            raise RuntimeError(
                "SQLite DATABASE_URL is not permitted outside local development. "
                "Configure a PostgreSQL DATABASE_URL (postgresql+psycopg2://...)."
            )
        sqlite_engine = create_engine(
            database_url,
            connect_args={"check_same_thread": False},
        )
        return sqlite_engine, "SQLite (Local Development)"

    try:
        is_postgres = database_url.startswith("postgresql")
        engine_kwargs = {"pool_pre_ping": True}
        if is_postgres:
            engine_kwargs["connect_args"] = _postgres_connect_args(database_url, is_development)
            engine_kwargs["pool_recycle"] = 300

        primary_engine = create_engine(database_url, **engine_kwargs)
        with primary_engine.connect() as conn:
            conn.execute(text("SELECT 1"))

        logger.info("Successfully connected to primary database (PostgreSQL).")
        return primary_engine, "PostgreSQL (Connected)"
    except Exception as exc:
        if not is_development:
            logger.error(
                f"Failed to connect to PostgreSQL in '{settings.ENVIRONMENT}' environment: {exc}"
            )
            raise

        logger.warning(
            f"Primary PostgreSQL not reachable ({exc}). Falling back to local SQLite engine for development."
        )
        fallback_engine = create_engine(
            sqlite_fallback_url,
            connect_args={"check_same_thread": False},
        )
        return fallback_engine, "SQLite (Development Fallback - PostgreSQL offline)"


engine, db_status_message = build_engine(
    database_url=settings.DATABASE_URL,
    is_development=settings.is_development,
    sqlite_fallback_url=settings.SQLITE_FALLBACK_URL,
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def check_db_health():
    """Utility function to test database connectivity for health checks."""
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return {
            "status": "connected",
            "dialect": engine.dialect.name,
            "info": db_status_message,
        }
    except Exception as exc:
        return {
            "status": "error",
            "dialect": engine.dialect.name if engine else "unknown",
            "detail": str(exc),
            "info": db_status_message,
        }
