from collections.abc import Collection, Sequence
from datetime import date

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import DBGame, DBMoppieAttendance, DBPlayer


def select_players_ordered_by_id(session: Session) -> Sequence[DBPlayer]:
    return session.scalars(select(DBPlayer).order_by(DBPlayer.id)).all()


def select_player_by_id(session: Session, player_id: int) -> DBPlayer | None:
    return session.get(DBPlayer, player_id)


def select_existing_player_ids(
    session: Session, player_ids: Collection[int]
) -> set[int]:
    return set(session.scalars(select(DBPlayer.id).where(DBPlayer.id.in_(player_ids))))


def select_season_moppie_scores(
    session: Session, season_start: date, next_season_start: date
) -> tuple[dict[int, int], int]:
    played_game_filters = (
        DBGame.date >= season_start,
        DBGame.date < next_season_start,
        DBGame.goals_odin.is_not(None),
        DBGame.goals_opponent.is_not(None),
    )
    attendance_counts = dict(
        session.execute(
            select(DBMoppieAttendance.player_id, func.count(DBMoppieAttendance.id))
            .join(DBGame, DBMoppieAttendance.game_id == DBGame.id)
            .where(*played_game_filters)
            .group_by(DBMoppieAttendance.player_id)
        ).all()
    )
    played_match_count = session.scalar(
        select(func.count(DBGame.id)).where(*played_game_filters)
    )
    return attendance_counts, played_match_count or 0


def insert_player(session: Session, db_player: DBPlayer) -> DBPlayer:
    session.add(db_player)
    session.flush()
    return db_player
