from typing import Annotated

from fastapi import APIRouter, Header, HTTPException, status

from app.database import SessionDependency
from app.games.match_report_access import (
    InvalidMatchReportAccessTokenError,
    verify_match_report_access_token,
)
from app.players.players_application import (
    PlayerNotFoundError,
    create_player,
    get_players,
    update_player_attributes,
)
from app.players.players_schemas import PlayerAttributesIn, PlayerIn, PlayerOut

router = APIRouter(prefix="/players", tags=["players"])
MATCH_REPORT_TOKEN_HEADER = "X-Match-Report-Token"


@router.get("")
def list_players(session: SessionDependency) -> list[PlayerOut]:
    return get_players(session)


@router.post("", status_code=status.HTTP_201_CREATED)
def add_player(player: PlayerIn, session: SessionDependency) -> PlayerOut:
    return create_player(session, player)


@router.put("/{player_id}/attributes", summary="Update player attributes")
def edit_player_attributes(
    player_id: int,
    attributes: PlayerAttributesIn,
    session: SessionDependency,
    match_report_token: Annotated[
        str | None,
        Header(alias=MATCH_REPORT_TOKEN_HEADER, min_length=1, max_length=4096),
    ] = None,
) -> PlayerOut:
    if match_report_token is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Match report access is invalid or expired",
        )
    try:
        verify_match_report_access_token(match_report_token)
    except InvalidMatchReportAccessTokenError as error:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Match report access is invalid or expired",
        ) from error

    try:
        player = update_player_attributes(session, player_id, attributes)
    except PlayerNotFoundError as error:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(error),
        ) from error
    return player
