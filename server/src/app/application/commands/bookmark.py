from dataclasses import dataclass

from app.application.common.bookmark import BookmarkNotFound, BookmarkRepository
from app.application.common.command import Command
from app.application.dto.bookmark import AddBookmarkDTO, SavedBookmark
from app.domain.entities.bookmark import Bookmark, BookmarkId
from app.domain.entities.user.value_objects import UserId


@dataclass(frozen=True)
class AddForUser:
    owner: UserId
    data: AddBookmarkDTO


@dataclass(frozen=True)
class DeleteForUser:
    owner: UserId
    id: BookmarkId


class AddBookmarkCommand(Command[AddForUser, SavedBookmark]):
    def __init__(self, repository: BookmarkRepository) -> None:
        self.repository = repository

    async def __call__(self, data: AddForUser) -> SavedBookmark:
        return await self.repository.save(Bookmark.create(data.owner, data.data.type, data.data.target_id))


class DeleteBookmarkCommand(Command[DeleteForUser, None]):
    def __init__(self, repository: BookmarkRepository) -> None:
        self.repository = repository

    async def __call__(self, data: DeleteForUser) -> None:
        if not await self.repository.delete(data.owner, data.id):
            raise BookmarkNotFound("Записът не е намерен.")
