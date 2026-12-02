"""add player date of birth

Revision ID: c2d5a899c22f
Revises: e12c97c453ab
Create Date: 2026-12-02 23:02:00.000000

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "c2d5a899c22f"
down_revision: str | Sequence[str] | None = "e12c97c453ab"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "players",
        sa.Column("date_of_birth", sa.Date(), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("players", "date_of_birth")
