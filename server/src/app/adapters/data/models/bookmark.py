from datetime import datetime
from typing import TYPE_CHECKING
from uuid import UUID

from sqlalchemy import DateTime, Enum, ForeignKey, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.adapters.data.models.base import Base
from app.domain.entities.bookmark import BookmarkType

if TYPE_CHECKING:
    from app.adapters.data.models.user import UserModel


class BookmarkModel(Base):
    __tablename__ = "bookmark"
    __table_args__ = (UniqueConstraint("user_id", "type", "target_id", name="uq_bookmark_target"),)

    id: Mapped[UUID] = mapped_column(primary_key=True)
    user_id: Mapped[UUID] = mapped_column(ForeignKey("user.id", ondelete="CASCADE"))
    type: Mapped[BookmarkType] = mapped_column(Enum(BookmarkType, name="bookmark_type"))
    target_id: Mapped[str] = mapped_column(String(128))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))

    user: Mapped["UserModel"] = relationship("UserModel", back_populates="bookmarks")
