"""Любими спирки и линии."""

import sqlalchemy as sa
from alembic import op

revision = "cd04273b8a19"
down_revision = "b7e1a4c2d9f0"
branch_labels = None
depends_on = None

kind = sa.Enum("BUS_STOP", "ROUTE", name="bookmark_type")


def upgrade() -> None:
    op.create_table(
        "bookmark",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("user_id", sa.Uuid(), sa.ForeignKey("user.id", ondelete="CASCADE"), nullable=False),
        sa.Column("type", kind, nullable=False),
        sa.Column("target_id", sa.String(128), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("user_id", "type", "target_id", name="uq_bookmark_target"),
    )


def downgrade() -> None:
    op.drop_table("bookmark")
    kind.drop(op.get_bind())
