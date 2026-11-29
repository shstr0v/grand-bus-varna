from typing import Protocol

from app.application.common.error import ApplicationError
from app.application.dto.bookmark import BookmarkDTO, BookmarkFilter, SavedBookmark
from app.domain.entities.bookmark import Bookmark, BookmarkId
from app.domain.entities.user.value_objects import UserId


class BookmarkNotFound(ApplicationError):
    pass


class BookmarkRepository(Protocol):
    async def save(self, bookmark: Bookmark) -> SavedBookmark: ...
    async def delete(self, owner: UserId, bookmark_id: BookmarkId) -> bool: ...


class BookmarkDAO(Protocol):
    async def list_for(self, owner: UserId, filters: BookmarkFilter) -> list[BookmarkDTO]: ...
