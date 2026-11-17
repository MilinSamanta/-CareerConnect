import logging
from sqlalchemy import create_engine, text
from sqlalchemy.orm import declarative_base, sessionmaker
from app.config import settings

logger = logging.getLogger(__name__)

# Determine database engine with fallback handling for initial development
def get_engine():
    try:
        # First attempt primary DATABASE_URL (PostgreSQL)
        engine = create_engine(
            settings.DATABASE_URL,
            pool_pre_ping=True,
            connect_args={"connect_timeout": 1} if "postgresql" in settings.DATABASE_URL else {}
        )
        # Test connection
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        logger.info("Successfully connected to primary database (PostgreSQL).")
        return engine, "PostgreSQL (Connected)"
    except Exception as e:
        logger.warning(
            f"Primary PostgreSQL not reachable ({e}). Falling back to local SQLite engine for development."
        )
        fallback_engine = create_engine(
            settings.SQLITE_FALLBACK_URL,
            connect_args={"check_same_thread": False}
        )
        return fallback_engine, "SQLite (Development Fallback - PostgreSQL offline)"

engine, db_status_message = get_engine()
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
            "info": db_status_message
        }
    except Exception as exc:
        return {
            "status": "error",
            "dialect": engine.dialect.name if engine else "unknown",
            "detail": str(exc),
            "info": db_status_message
        }
