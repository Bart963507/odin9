"""add player attributes

Revision ID: a61e9c4d2f73
Revises: 33d397bd90bb
Create Date: 2026-12-02 22:26:00.000000

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "a61e9c4d2f73"
down_revision: str | Sequence[str] | None = "33d397bd90bb"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("players", sa.Column("height_cm", sa.Float(), nullable=True))
    op.add_column("players", sa.Column("weight_kg", sa.Float(), nullable=True))
    op.add_column("players", sa.Column("age", sa.Integer(), nullable=True))
    op.add_column(
        "players",
        sa.Column("relationship_status", sa.String(length=50), nullable=True),
    )
    op.add_column("players", sa.Column("hairiness", sa.Integer(), nullable=True))
    op.add_column("players", sa.Column("aggression", sa.Integer(), nullable=True))
    op.add_column("players", sa.Column("self_control", sa.Integer(), nullable=True))
    op.add_column("players", sa.Column("speed", sa.Integer(), nullable=True))
    op.add_column("players", sa.Column("third_half_work", sa.Integer(), nullable=True))
    op.add_column("players", sa.Column("tackling", sa.Integer(), nullable=True))
    op.add_column(
        "players", sa.Column("training_readiness", sa.Integer(), nullable=True)
    )
    op.add_column(
        "players", sa.Column("supporters_favorite", sa.Integer(), nullable=True)
    )


def downgrade() -> None:
    op.drop_column("players", "supporters_favorite")
    op.drop_column("players", "training_readiness")
    op.drop_column("players", "tackling")
    op.drop_column("players", "third_half_work")
    op.drop_column("players", "speed")
    op.drop_column("players", "self_control")
    op.drop_column("players", "aggression")
    op.drop_column("players", "hairiness")
    op.drop_column("players", "relationship_status")
    op.drop_column("players", "age")
    op.drop_column("players", "weight_kg")
    op.drop_column("players", "height_cm")
