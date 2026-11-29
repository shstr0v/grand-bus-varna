from dishka import Provider, Scope, WithParents, provide_all

from app.application.commands.bookmark import AddBookmarkCommand, DeleteBookmarkCommand
from app.application.commands.user import CreateGuestCommand


class CommandProvider(Provider):
    scope = Scope.REQUEST

    provides = provide_all(
        WithParents[AddBookmarkCommand],
        WithParents[DeleteBookmarkCommand],
        WithParents[CreateGuestCommand],
    )
