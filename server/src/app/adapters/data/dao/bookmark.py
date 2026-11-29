from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.adapters.data.models import BookmarkModel
from app.application.common.bookmark import BookmarkDAO
from app.application.dto.bookmark import BookmarkDTO, BookmarkFilter
from app.domain.entities.user.value_objects import UserId


class SQLBookmarkDAO(BookmarkDAO):
    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def list_for(self, owner: UserId, filters: BookmarkFilter) -> list[BookmarkDTO]:
        statement = select(BookmarkModel).filter_by(user_id=owner.value)
        if filters.type is not None:
            statement = statement.filter_by(type=filters.type)
        statement = statement.order_by(BookmarkModel.created_at.desc(), BookmarkModel.id.desc())
        rows = await self.session.scalars(statement.limit(filters.limit).offset(filters.offset))
        return [BookmarkDTO(row.id, row.type, row.target_id, row.created_at) for row in rows]
