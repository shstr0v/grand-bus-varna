from app.adapters.auth.idp import SessionIdProvider
from app.application.common.bookmark import BookmarkDAO
from app.application.common.query import Query
from app.application.dto.bookmark import BookmarkFilter, BookmarkPage


class ListBookmarks(Query[BookmarkFilter, BookmarkPage]):
    def __init__(self, idp: SessionIdProvider, dao: BookmarkDAO) -> None:
        self.idp = idp
        self.dao = dao

    async def __call__(self, data: BookmarkFilter) -> BookmarkPage:
        items = await self.dao.list_for(await self.idp.get_current_id(), data)
        return BookmarkPage(items, data.limit, data.offset)
