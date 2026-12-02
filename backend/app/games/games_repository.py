from collections.abc import Sequence

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models import DBGame


def select_games_ordered_by_date(session: Session) -> Sequence[DBGame]:
    return session.scalars(
        select(DBGame)
        .options(selectinload(DBGame.moppie_attendances))
        .order_by(DBGame.date, DBGame.id)
    ).all()


def select_game_by_id(session: Session, game_id: int) -> DBGame | None:
    return session.scalar(select(DBGame).where(DBGame.id == game_id).with_for_update())


def insert_game(session: Session, db_game: DBGame) -> DBGame:
    session.add(db_game)
    session.flush()
    return db_game
