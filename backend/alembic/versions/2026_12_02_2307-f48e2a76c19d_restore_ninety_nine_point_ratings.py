"""restore ninety-nine point player ratings

Revision ID: f48e2a76c19d
Revises: c2d5a899c22f
Create Date: 2026-12-02 23:07:00.000000

"""

from collections.abc import Sequence

from alembic import op

revision: str = "f48e2a76c19d"
down_revision: str | Sequence[str] | None = "c2d5a899c22f"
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
)


def upgrade() -> None:
    op.drop_constraint("ck_players_ratings_1_to_5", "players", type_="check")
    for column in RATING_COLUMNS:
        op.execute(
            f"""
            UPDATE players
            SET {column} = CASE
                WHEN {column} IS NULL THEN NULL
                WHEN {column} <= 1 THEN 1
                WHEN {column} = 2 THEN 25
                WHEN {column} = 3 THEN 50
                WHEN {column} = 4 THEN 75
                ELSE 99
            END
            """
        )

    op.create_check_constraint(
        "ck_players_ratings_1_to_99",
        "players",
        "hairiness BETWEEN 1 AND 99 "
        "AND aggression BETWEEN 1 AND 99 "
        "AND self_control BETWEEN 1 AND 99 "
        "AND speed BETWEEN 1 AND 99 "
        "AND third_half_work BETWEEN 1 AND 99 "
        "AND tackling BETWEEN 1 AND 99 "
        "AND training_readiness BETWEEN 1 AND 99",
    )


def downgrade() -> None:
    op.drop_constraint("ck_players_ratings_1_to_99", "players", type_="check")
    for column in RATING_COLUMNS:
        op.execute(
            f"""
            UPDATE players
            SET {column} = CASE
                WHEN {column} IS NULL THEN NULL
                WHEN {column} <= 12 THEN 1
                WHEN {column} <= 37 THEN 2
                WHEN {column} <= 62 THEN 3
                WHEN {column} <= 87 THEN 4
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
