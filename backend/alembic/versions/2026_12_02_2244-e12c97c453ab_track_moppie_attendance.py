"""track moppie attendance and use five-point ratings

Revision ID: e12c97c453ab
Revises: a61e9c4d2f73
Create Date: 2026-12-02 22:44:00.000000

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "e12c97c453ab"
down_revision: str | Sequence[str] | None = "a61e9c4d2f73"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

RATING_COLUMNS = (
    "hairiness",
    "aggression",
    "self_control",
    "speed",
    "third_half_work",
    "tackling",
    "training_readiness",
    "moppie_score",
)


def upgrade() -> None:
    op.alter_column(
        "players",
        "supporters_favorite",
        new_column_name="moppie_score",
        existing_type=sa.Integer(),
        existing_nullable=True,
    )
    for column in RATING_COLUMNS:
        op.execute(
            f"""
            UPDATE players
            SET {column} = CASE
                WHEN {column} IS NULL THEN NULL
                WHEN {column} <= 19 THEN 1
                WHEN {column} <= 39 THEN 2
                WHEN {column} <= 59 THEN 3
                WHEN {column} <= 79 THEN 4
                ELSE 5
            END
            """
        )

    op.create_check_constraint(
        "ck_players_ratings_1_to_5",
        "players",
        "hairiness BETWEEN 1 AND 5 "
        "AND aggression BETWEEN 1 AND 5 "
        "AND self_control BETWEEN 1 AND 5 "
        "AND speed BETWEEN 1 AND 5 "
        "AND third_half_work BETWEEN 1 AND 5 "
        "AND tackling BETWEEN 1 AND 5 "
        "AND training_readiness BETWEEN 1 AND 5",
    )
    op.create_table(
        "moppie_attendances",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("game_id", sa.Integer(), nullable=False),
        sa.Column("player_id", sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(["game_id"], ["games.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["player_id"], ["players.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "game_id", "player_id", name="uq_moppie_attendances_game_player"
        ),
    )
    op.create_index(
        "ix_moppie_attendances_game_id",
        "moppie_attendances",
        ["game_id"],
    )
    op.create_index(
        "ix_moppie_attendances_player_id",
        "moppie_attendances",
        ["player_id"],
    )


def downgrade() -> None:
    op.drop_index("ix_moppie_attendances_player_id", table_name="moppie_attendances")
    op.drop_index("ix_moppie_attendances_game_id", table_name="moppie_attendances")
    op.drop_table("moppie_attendances")
    op.drop_constraint("ck_players_ratings_1_to_5", "players", type_="check")

    for column in RATING_COLUMNS:
        op.execute(
            f"""
            UPDATE players
            SET {column} = CASE
                WHEN {column} IS NULL THEN NULL
                WHEN {column} <= 1 THEN 0
                WHEN {column} = 2 THEN 25
                WHEN {column} = 3 THEN 50
                WHEN {column} = 4 THEN 75
                ELSE 99
            END
            """
        )

    op.alter_column(
        "players",
        "moppie_score",
        new_column_name="supporters_favorite",
        existing_type=sa.Integer(),
        existing_nullable=True,
    )
