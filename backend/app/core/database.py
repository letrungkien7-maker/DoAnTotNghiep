import logging
import time
from typing import Any, Dict, Generator

from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import settings

# Database Engine
engine = create_engine(
    settings.sync_database_url,
    pool_pre_ping=True,
    pool_size=10,
    max_overflow=20,
    connect_args={"connect_timeout": 3} if "sqlite" not in settings.sync_database_url else {},
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db() -> Generator[Session, None, None]:
    """FastAPI Dependency for database session lifecycle."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


logger = logging.getLogger("app.database")


def check_db_connection() -> Dict[str, Any]:
    """Test connection to the configured database and return diagnostic info."""
    start_time = time.time()
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        latency_ms = round((time.time() - start_time) * 1000, 2)
        return {
            "status": "connected",
            "dialect": engine.dialect.name,
            "latency_ms": latency_ms,
            "error": None,
        }
    except Exception as exc:
        logger.error(f"Database connection check failed: {exc}", exc_info=True)
        latency_ms = round((time.time() - start_time) * 1000, 2)
        error_msg = str(exc)
        if settings.APP_ENV.lower() == "production" or not settings.DEBUG:
            error_msg = "Database connection failed"
        return {
            "status": "disconnected",
            "dialect": engine.dialect.name,
            "latency_ms": latency_ms,
            "error": error_msg,
        }
