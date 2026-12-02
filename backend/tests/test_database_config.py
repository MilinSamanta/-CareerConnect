import pytest
from app.config import normalize_database_url
from app.database import build_engine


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


def test_production_does_not_fallback_to_sqlite(tmp_path):
    sqlite_fallback = f"sqlite:///{(tmp_path / 'fallback.db').as_posix()}"
    unreachable_pg = "postgresql+psycopg2://user:pass@127.0.0.1:59999/nonexistent?sslmode=require"

    with pytest.raises(Exception):
        build_engine(
            database_url=unreachable_pg,
            is_development=False,
            sqlite_fallback_url=sqlite_fallback,
        )


def test_production_rejects_sqlite_url(tmp_path):
    sqlite_url = f"sqlite:///{(tmp_path / 'prod.db').as_posix()}"

    with pytest.raises(RuntimeError, match="not permitted outside local development"):
        build_engine(
            database_url=sqlite_url,
            is_development=False,
            sqlite_fallback_url=sqlite_url,
        )


def test_development_falls_back_to_sqlite_when_local_pg_offline(tmp_path):
    sqlite_fallback = f"sqlite:///{(tmp_path / 'dev_fallback.db').as_posix()}"
    unreachable_pg = "postgresql+psycopg2://postgres:postgres@localhost:59999/careerconnect_db"

    engine, status_msg = build_engine(
        database_url=unreachable_pg,
        is_development=True,
        sqlite_fallback_url=sqlite_fallback,
    )
    assert engine.dialect.name == "sqlite"
    assert "SQLite" in status_msg
    engine.dispose()
