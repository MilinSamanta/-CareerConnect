import logging
import threading
from typing import Tuple
from sqlalchemy import create_engine, text
from sqlalchemy.engine import Engine
from sqlalchemy.orm import declarative_base, sessionmaker
from app.config import settings

logger = logging.getLogger(__name__)

_init_lock = threading.Lock()


def _postgres_connect_args(database_url: str, is_development: bool) -> dict:
    """
    Build PostgreSQL connect_args with a bounded connection timeout without
    overriding any SSL parameters already supplied in DATABASE_URL (e.g. ?sslmode=require).
    """
    is_local = "@localhost" in database_url or "@127.0.0.1" in database_url
    timeout = 2 if (is_development and is_local) else 5
    return {"connect_timeout": timeout}


def build_engine(
    database_url: str,
    is_development: bool,
) -> Tuple[Engine, str]:
    """
    Create a SQLAlchemy Engine lazily WITHOUT opening any network connection.
    Rejects SQLite URLs outside local development.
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

    engine_kwargs: dict = {"pool_pre_ping": True}
    if database_url.startswith("postgresql"):
        engine_kwargs["connect_args"] = _postgres_connect_args(database_url, is_development)
        engine_kwargs["pool_recycle"] = 300

    primary_engine = create_engine(database_url, **engine_kwargs)
    return primary_engine, "PostgreSQL (Configured)"


engine, db_status_message = build_engine(
    database_url=settings.DATABASE_URL,
    is_development=settings.is_development,
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def init_database(
    database_url: str | None = None,
    is_development: bool | None = None,
    sqlite_fallback_url: str | None = None,
) -> Tuple[Engine, str]:
    """
    Verify database connectivity and initialize relational schema tables.
    Executed during FastAPI lifespan startup (never at module import time).

    - In production (is_development=False): verifies PostgreSQL connectivity and
      creates tables; raises immediately on failure without SQLite fallback.
    - In development (is_development=True): falls back to local SQLite if
      PostgreSQL is unreachable and rebinds module engine + SessionLocal.
    """
    target_url = database_url if database_url is not None else settings.DATABASE_URL
    dev_mode = settings.is_development if is_development is None else is_development
    fallback_url = (
        sqlite_fallback_url if sqlite_fallback_url is not None else settings.SQLITE_FALLBACK_URL
    )

    with _init_lock:
        global engine, db_status_message

        # Ensure all ORM models are registered on Base.metadata before create_all
        import app.models  # noqa: F401

        active_engine, status_msg = build_engine(
            database_url=target_url,
            is_development=dev_mode,
        )

        if target_url.startswith("sqlite"):
            with active_engine.connect() as conn:
                conn.execute(text("SELECT 1"))
            Base.metadata.create_all(bind=active_engine)
            engine = active_engine
            db_status_message = status_msg
            SessionLocal.configure(bind=active_engine)
            return active_engine, status_msg

        try:
            with active_engine.connect() as conn:
                conn.execute(text("SELECT 1"))
            logger.info("Successfully connected to primary database (PostgreSQL).")
            Base.metadata.create_all(bind=active_engine)
            logger.info("Database schema tables successfully initialized.")

            if engine is not active_engine:
                engine.dispose()
            engine = active_engine
            db_status_message = "PostgreSQL (Connected)"
            SessionLocal.configure(bind=active_engine)
            return active_engine, db_status_message

        except Exception as exc:
            active_engine.dispose()
            if not dev_mode:
                logger.error(
                    f"Database initialization failed in '{settings.ENVIRONMENT}' environment: {exc}"
                )
                raise

            logger.warning(
                f"Primary PostgreSQL not reachable ({exc}). "
                "Falling back to local SQLite engine for development."
            )
            fallback_engine = create_engine(
                fallback_url,
                connect_args={"check_same_thread": False},
            )
            with fallback_engine.connect() as conn:
                conn.execute(text("SELECT 1"))
            Base.metadata.create_all(bind=fallback_engine)

            if engine is not fallback_engine:
                engine.dispose()
            engine = fallback_engine
            db_status_message = "SQLite (Development Fallback - PostgreSQL offline)"
            SessionLocal.configure(bind=fallback_engine)
            return fallback_engine, db_status_message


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
