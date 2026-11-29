from sqlalchemy import delete, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from app.adapters.data.models import BookmarkModel
from app.application.common.bookmark import BookmarkRepository
from app.application.dto.bookmark import BookmarkDTO, SavedBookmark
from app.domain.entities.bookmark import Bookmark, BookmarkId
from app.domain.entities.user.value_objects import UserId


def to_dto(row: BookmarkModel) -> BookmarkDTO:
    return BookmarkDTO(row.id, row.type, row.target_id, row.created_at)


class SQLBookmarkRepository(BookmarkRepository):
    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def save(self, bookmark: Bookmark) -> SavedBookmark:
        target = dict(user_id=bookmark.user_id.value, type=bookmark.type, target_id=bookmark.target_id.value)
        statement = (
            insert(BookmarkModel)
            .values(**target, id=bookmark.id.value, created_at=bookmark.created_at)
            .on_conflict_do_nothing(constraint="uq_bookmark_target")
            .returning(BookmarkModel)
        )
        while True:
            inserted = await self.session.scalar(statement)
            if inserted is not None:
                return SavedBookmark(to_dto(inserted), created=True)
            existing = await self.session.scalar(select(BookmarkModel).filter_by(**target))
            if existing is not None:
                return SavedBookmark(to_dto(existing), created=False)
            # A concurrent delete removed the conflict before our SELECT. Retry the insert.

    async def delete(self, owner: UserId, bookmark_id: BookmarkId) -> bool:
        statement = delete(BookmarkModel).filter_by(user_id=owner.value, id=bookmark_id.value)
        return await self.session.scalar(statement.returning(BookmarkModel.id)) is not None
