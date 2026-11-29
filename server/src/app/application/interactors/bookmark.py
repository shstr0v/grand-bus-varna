from app.application.commands.bookmark import AddBookmarkCommand, AddForUser, DeleteBookmarkCommand, DeleteForUser
from app.adapters.auth.idp import SessionIdProvider
from app.application.common.interactor import Interactor
from app.application.common.uow import UoW
from app.application.dto.bookmark import AddBookmarkDTO, SavedBookmark
from app.domain.entities.bookmark import BookmarkId


class AddBookmark(Interactor[AddBookmarkDTO, SavedBookmark]):
    def __init__(self, idp: SessionIdProvider, command: AddBookmarkCommand, uow: UoW) -> None:
        self.idp = idp
        self.command = command
        self.uow = uow

    async def __call__(self, data: AddBookmarkDTO) -> SavedBookmark:
        result = await self.command(AddForUser(await self.idp.get_current_id(), data))
        await self.uow.commit()
        return result


class DeleteBookmark(Interactor[BookmarkId, None]):
    def __init__(self, idp: SessionIdProvider, command: DeleteBookmarkCommand, uow: UoW) -> None:
        self.idp = idp
        self.command = command
        self.uow = uow

    async def __call__(self, data: BookmarkId) -> None:
        await self.command(DeleteForUser(await self.idp.get_current_id(), data))
        await self.uow.commit()
