from sqlalchemy.orm import Session

from app.models import DBPlayer
from app.players.players_repository import (
    insert_player,
    select_player_by_id,
    select_players_ordered_by_id,
)
from app.players.players_schemas import PlayerAttributesIn, PlayerIn, PlayerOut


class PlayerNotFoundError(Exception):
    pass


def get_players(session: Session) -> list[PlayerOut]:
    return [
        to_player_out(db_player) for db_player in select_players_ordered_by_id(session)
    ]


def create_player(session: Session, player: PlayerIn) -> PlayerOut:
    db_player = insert_player(session, to_db_player(player))
    session.commit()
    return to_player_out(db_player)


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
    return to_player_out(db_player)


def to_player_out(db_player: DBPlayer) -> PlayerOut:
    player = PlayerOut.model_validate(db_player)
    moppie_score = db_player.moppie_score
    displayed_score = (
        min(moppie_score, 99)
        if moppie_score is not None and moppie_score > 0
        else None
    )
    return player.model_copy(update={"moppie_score": displayed_score})


def to_db_player(player: PlayerIn) -> DBPlayer:
    return DBPlayer(
        first_name=player.first_name,
        last_name=player.last_name,
        role=player.role.value,
        position=player.position,
        number=player.number,
    )
