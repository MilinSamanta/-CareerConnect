import asyncio
import pytest
from sqlalchemy import text
from app import database
from app.config import normalize_database_url
from app.main import lifespan, app


def test_normalize_database_url_preserves_neon_ssl():
    neon_url = (
        "postgresql+psycopg2://user:pass@ep-cool-sky-12345.us-east-2.aws.neon.tech/"
        "neondb?sslmode=require&channel_binding=require"
    )
    assert normalize_database_url(neon_url) == neon_url


def test_normalize_postgres_schemes_to_psycopg2():
    raw_postgres = "postgres://user:pass@ep-host.neon.tech/neondb?sslmode=require"
    raw_postgresql = "postgresql://user:pass@ep-host.neon.tech/neondb?sslmode=require"
    expected = "postgresql+psycopg2://user:pass@ep-host.neon.tech/neondb?sslmode=require"

    assert normalize_database_url(raw_postgres) == expected
    assert normalize_database_url(raw_postgresql) == expected


@pytest.mark.parametrize(
    "bad_url",
    [
        "postgresql+psycopyg2://user:pass@ep-host.neon.tech/neondb?sslmode=require",
        "postgresql+psycopy2://user:pass@ep-host.neon.tech/neondb?sslmode=require",
        "postgres+psycopyg2://user:pass@ep-host.neon.tech/neondb",
    ],
)
def test_rejects_misspelled_psycopg2_dialect(bad_url: str):
    with pytest.raises(ValueError, match="psycopg2"):
        normalize_database_url(bad_url)


def test_build_engine_is_lazy_and_does_not_connect(monkeypatch):
    def fail_connect(*args, **kwargs):
        raise AssertionError("Database connection attempted during build_engine()!")

    from sqlalchemy.engine import Engine
    monkeypatch.setattr(Engine, "connect", fail_connect)

    eng, status_msg = database.build_engine(
        database_url="postgresql+psycopg2://user:pass@ep-host.neon.tech/neondb?sslmode=require",
        is_development=False,
    )
    assert eng.dialect.name == "postgresql"
    assert "PostgreSQL" in status_msg
    eng.dispose()


def test_production_does_not_fallback_to_sqlite(tmp_path):
    sqlite_fallback = f"sqlite:///{(tmp_path / 'fallback.db').as_posix()}"
    unreachable_pg = "postgresql+psycopg2://user:pass@127.0.0.1:59999/nonexistent?sslmode=require"

    with pytest.raises(Exception):
        database.init_database(
            database_url=unreachable_pg,
            is_development=False,
            sqlite_fallback_url=sqlite_fallback,
        )


def test_production_rejects_sqlite_url(tmp_path):
    sqlite_url = f"sqlite:///{(tmp_path / 'prod.db').as_posix()}"

    with pytest.raises(RuntimeError, match="not permitted outside local development"):
        database.init_database(
            database_url=sqlite_url,
            is_development=False,
            sqlite_fallback_url=sqlite_url,
        )


def test_development_falls_back_to_sqlite_and_rebinds_sessionlocal(tmp_path):
    sqlite_fallback = f"sqlite:///{(tmp_path / 'dev_fallback.db').as_posix()}"
    unreachable_pg = "postgresql+psycopg2://postgres:postgres@localhost:59999/careerconnect_db"

    prev_engine = database.engine
    prev_msg = database.db_status_message
    try:
        active_engine, status_msg = database.init_database(
            database_url=unreachable_pg,
            is_development=True,
            sqlite_fallback_url=sqlite_fallback,
        )
        assert active_engine.dialect.name == "sqlite"
        assert "SQLite" in status_msg
        assert database.engine is active_engine

        # Verify SessionLocal uses the rebound fallback engine
        db = database.SessionLocal()
        try:
            assert db.get_bind() is active_engine
            assert db.execute(text("SELECT 1")).scalar() == 1
        finally:
            db.close()
    finally:
        database.engine = prev_engine
        database.db_status_message = prev_msg
        database.SessionLocal.configure(bind=prev_engine)
        active_engine.dispose()


def test_lifespan_propagates_production_failure(monkeypatch):
    def failing_init():
        raise RuntimeError("PostgreSQL unreachable in production")

    monkeypatch.setattr("app.main.init_database", failing_init)

    async def run_lifespan():
        async with lifespan(app):
            pass

    with pytest.raises(RuntimeError, match="PostgreSQL unreachable in production"):
        asyncio.run(run_lifespan())
