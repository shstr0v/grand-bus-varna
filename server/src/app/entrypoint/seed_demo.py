"""Създава два профила за локална демонстрация."""

import asyncio
from datetime import UTC, datetime
from uuid import NAMESPACE_URL, uuid5

from argon2 import PasswordHasher
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import create_async_engine

from app.adapters.config import Config
from app.adapters.data.models import UserModel


async def main() -> None:
    engine = create_async_engine(Config.load_from_environment().database.connection_url)
    hasher = PasswordHasher()
    try:
        async with engine.begin() as conn:
            for i in (1, 2):
                email = f"jury{i}@grandvarna.example"
                statement = insert(UserModel).values(
                    id=uuid5(NAMESPACE_URL, email),
                    email=email,
                    status="active",
                    hashed_password=hasher.hash(f"VarnaDemo{i}!"),
                    created_at=datetime.now(UTC),
                )
                await conn.execute(statement.on_conflict_do_nothing(index_elements=["id"]))
    finally:
        await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())
