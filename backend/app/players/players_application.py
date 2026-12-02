import datetime

from sqlalchemy.orm import Session

from app.models import DBPlayer
from app.players.players_repository import (
    insert_player,
    select_player_by_id,
    select_players_ordered_by_id,
    select_season_moppie_scores,
)
from app.players.players_schemas import PlayerAttributesIn, PlayerIn, PlayerOut

SEASON_START_MONTH = 7


class PlayerNotFoundError(Exception):
    pass


def get_players(session: Session) -> list[PlayerOut]:
    season_start, next_season_start = current_season_dates(datetime.date.today())
    moppie_scores, moppie_score_max = select_season_moppie_scores(
        session, season_start, next_season_start
    )
    return [
        to_player_out(
            db_player,
            moppie_scores.get(db_player.id, 0),
            moppie_score_max,
        )
        for db_player in select_players_ordered_by_id(session)
    ]


def create_player(session: Session, player: PlayerIn) -> PlayerOut:
    db_player = insert_player(session, to_db_player(player))
    session.commit()
    return to_current_season_player_out(session, db_player)


def update_player_attributes(
    session: Session, player_id: int, attributes: PlayerAttributesIn
) -> PlayerOut:
    db_player = select_player_by_id(session, player_id)
    if db_player is None:
        raise PlayerNotFoundError(f"Unknown player id: {player_id}")

    db_player.height_cm = attributes.height_cm
    db_player.weight_kg = attributes.weight_kg
    db_player.date_of_birth = attributes.date_of_birth
    db_player.relationship_status = attributes.relationship_status
    db_player.hairiness = attributes.hairiness
    db_player.aggression = attributes.aggression
    db_player.self_control = attributes.self_control
    db_player.speed = attributes.speed
    db_player.third_half_work = attributes.third_half_work
    db_player.tackling = attributes.tackling
    db_player.training_readiness = attributes.training_readiness
    session.commit()
    return to_current_season_player_out(session, db_player)


def current_season_dates(today: datetime.date) -> tuple[datetime.date, datetime.date]:
    season_start_year = (
        today.year if today.month >= SEASON_START_MONTH else today.year - 1
    )
    season_start = datetime.date(season_start_year, SEASON_START_MONTH, 1)
    next_season_start = datetime.date(season_start_year + 1, SEASON_START_MONTH, 1)
    return season_start, next_season_start


def to_current_season_player_out(session: Session, db_player: DBPlayer) -> PlayerOut:
    season_start, next_season_start = current_season_dates(datetime.date.today())
    moppie_scores, moppie_score_max = select_season_moppie_scores(
        session, season_start, next_season_start
    )
    return to_player_out(
        db_player,
        moppie_scores.get(db_player.id, 0),
        moppie_score_max,
    )


def to_player_out(
    db_player: DBPlayer, moppie_score: int, moppie_score_max: int
) -> PlayerOut:
    return PlayerOut(
        id=db_player.id,
        first_name=db_player.first_name,
        last_name=db_player.last_name,
        role=db_player.role,
        position=db_player.position,
        number=db_player.number,
        height_cm=db_player.height_cm,
        weight_kg=db_player.weight_kg,
        bmi=db_player.bmi,
        date_of_birth=db_player.date_of_birth,
        age=db_player.age,
        relationship_status=db_player.relationship_status,
        hairiness=db_player.hairiness,
        aggression=db_player.aggression,
        self_control=db_player.self_control,
        speed=db_player.speed,
        third_half_work=db_player.third_half_work,
        tackling=db_player.tackling,
        training_readiness=db_player.training_readiness,
        moppie_score=moppie_score,
        moppie_score_max=moppie_score_max,
    )


def to_db_player(player: PlayerIn) -> DBPlayer:
    return DBPlayer(
        first_name=player.first_name,
        last_name=player.last_name,
        role=player.role.value,
        position=player.position,
        number=player.number,
    )
