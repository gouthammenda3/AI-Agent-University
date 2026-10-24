"""Development schema setup only. Never run this at server startup or during Publish."""
import os
from pathlib import Path
import psycopg
from .storage import seed_catalog


def migrate():
    if os.getenv("NODE_ENV") == "production":
        raise RuntimeError("This development migration command must not target production.")
    with psycopg.connect(os.environ["DATABASE_URL"]) as conn:
        # Versioned idempotent initial schema; subsequent migrations must be additive.
        for path in sorted((Path(__file__).parent / "migrations").glob("*.sql")):
            conn.execute(path.read_text())
    with psycopg.connect(os.environ["DATABASE_URL"]) as conn:
        seed_catalog(conn)


if __name__ == "__main__":
    migrate()
