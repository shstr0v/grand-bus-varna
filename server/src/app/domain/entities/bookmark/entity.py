from dataclasses import dataclass
from datetime import UTC, datetime
from uuid import uuid4

from app.domain.common.entity import Entity
from app.domain.entities.bookmark.enum import BookmarkType
from app.domain.entities.bookmark.value_objects import BookmarkId, TargetId
from app.domain.entities.user.value_objects import UserId


@dataclass(frozen=True)
class Bookmark(Entity):
    id: BookmarkId
    user_id: UserId
    type: BookmarkType
    target_id: TargetId
    created_at: datetime

    @classmethod
    def create(cls, owner: UserId, kind: BookmarkType, target: TargetId) -> "Bookmark":
        return cls(BookmarkId(uuid4()), owner, kind, target, datetime.now(UTC))
