from fastapi import APIRouter, HTTPException, status

from app.database import SessionDependency
from app.games.games_application import (
    FixtureMismatchError,
    MatchAlreadyReportedError,
    UnknownGameError,
    UnknownPlayersError,
    create_match_report,
    get_games,
    update_match_report,
)
from app.games.games_schemas import GameOut, MatchReportIn

router = APIRouter(prefix="/games", tags=["games"])


@router.get("")
def list_games(session: SessionDependency) -> list[GameOut]:
    return get_games(session)


@router.post("", status_code=status.HTTP_201_CREATED)
def add_match_report(report: MatchReportIn, session: SessionDependency) -> GameOut:
    try:
        return create_match_report(session, report)
    except UnknownGameError as error:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Unknown game id: {error.game_id}",
        ) from error
    except MatchAlreadyReportedError as error:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Game {error.game_id} already has a score",
        ) from error
    except UnknownPlayersError as error:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=f"Unknown player ids: {error.player_ids}",
        ) from error
    except FixtureMismatchError as error:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=str(error),
        ) from error


@router.put("/{game_id}")
def edit_match_report(
    game_id: int, report: MatchReportIn, session: SessionDependency
) -> GameOut:
    try:
        return update_match_report(session, game_id, report)
    except UnknownGameError as error:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Unknown game id: {error.game_id}",
        ) from error
    except UnknownPlayersError as error:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=f"Unknown player ids: {error.player_ids}",
        ) from error
    except FixtureMismatchError as error:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=str(error),
        ) from error
