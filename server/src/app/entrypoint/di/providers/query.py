from dishka import Provider, Scope, WithParents, provide_all

from app.application.queries.bookmark import ListBookmarks
from app.application.queries.user import GetMe


class QueryProvider(Provider):
    scope = Scope.REQUEST

    provides = provide_all(
        WithParents[ListBookmarks],
        WithParents[GetMe],
    )
