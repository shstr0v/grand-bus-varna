from dataclasses import dataclass
from datetime import datetime
from uuid import UUID

from app.domain.entities.bookmark import BookmarkType, TargetId


@dataclass(frozen=True)
class AddBookmarkDTO:
    type: BookmarkType
    target_id: TargetId


@dataclass(frozen=True)
class BookmarkDTO:
    id: UUID
    type: BookmarkType
    target_id: str
    created_at: datetime


@dataclass(frozen=True)
class SavedBookmark:
    item: BookmarkDTO
    created: bool


@dataclass(frozen=True)
class BookmarkFilter:
    type: BookmarkType | None
    limit: int
    offset: int


@dataclass(frozen=True)
class BookmarkPage:
    items: list[BookmarkDTO]
    limit: int
    offset: int
