from typing import Annotated
from uuid import UUID

from dishka.integrations.fastapi import FromDishka, inject
from fastapi import APIRouter, Query, Response
from pydantic import BaseModel, ConfigDict, StringConstraints

from app.application.dto.bookmark import AddBookmarkDTO, BookmarkDTO, BookmarkFilter, BookmarkPage
from app.application.interactors.bookmark import AddBookmark, DeleteBookmark
from app.application.queries.bookmark import ListBookmarks
from app.domain.entities.bookmark import BookmarkId, BookmarkType, TargetId

router = APIRouter(prefix="/bookmarks", tags=["Bookmarks"])


class CreateBookmarkRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    type: BookmarkType
    target_id: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=128)]


@router.post(
    "",
    summary="Add to bookmarks",
    status_code=201,
    responses={200: {"model": BookmarkDTO, "description": "Already in bookmarks."}},
)
@inject
async def add_bookmark(
    data: CreateBookmarkRequest, response: Response, interactor: FromDishka[AddBookmark]
) -> BookmarkDTO:
    result = await interactor(AddBookmarkDTO(data.type, TargetId(data.target_id)))
    response.status_code = 201 if result.created else 200
    return result.item


@router.get("", summary="Bookmarks")
@inject
async def list_bookmarks(
    query: FromDishka[ListBookmarks],
    type: BookmarkType | None = None,
    limit: Annotated[int, Query(ge=1, le=200)] = 100,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> BookmarkPage:
    return await query(BookmarkFilter(type, limit, offset))


@router.delete(
    "/{bookmark_id}",
    summary="Remove from bookmarks",
    status_code=204,
    responses={404: {"description": "Bookmark not found."}},
)
@inject
async def delete_bookmark(bookmark_id: UUID, interactor: FromDishka[DeleteBookmark]) -> None:
    await interactor(BookmarkId(bookmark_id))
