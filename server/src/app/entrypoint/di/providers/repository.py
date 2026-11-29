from dishka import Provider, Scope, WithParents, provide_all

from app.adapters.data.repository import (
    SQLBookmarkRepository,
    OtpRepositoryImpl,
    UserRepositoryImpl,
)


class RepositoryProvider(Provider):
    scope = Scope.REQUEST

    provides = provide_all(
        WithParents[SQLBookmarkRepository],
        WithParents[OtpRepositoryImpl],
        WithParents[UserRepositoryImpl],
    )
