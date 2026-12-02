from typing import Annotated

from fastapi import APIRouter, Depends, Header, HTTPException, status

from app.auth.auth_schemas import TokenOut
from app.database import SessionDependency
from app.games.games_application import (
    FixtureMismatchError,
    InvalidMatchReportPasswordError,
    MatchAlreadyReportedError,
    MatchReportPasswordNotConfiguredError,
    UnknownGameError,
    UnknownPlayersError,
    create_match_report,
    get_games,
    update_match_report,
    verify_match_report_password,
)
from app.games.games_schemas import GameOut, MatchReportIn
from app.games.match_report_access import (
    InvalidMatchReportAccessTokenError,
    issue_match_report_access_token,
    verify_match_report_access_token,
)
from app.rate_limit import global_rate_limit

router = APIRouter(prefix="/games", tags=["games"])
MATCH_REPORT_PASSWORD_HEADER = "X-Match-Report-Password"
MATCH_REPORT_TOKEN_HEADER = "X-Match-Report-Token"


@router.post(
    "/verify-match-report-password",
    summary="Verify match-report password and issue access token",
    dependencies=[Depends(global_rate_limit("5/minute", "match-report-password"))],
)
def verify_match_report_password_for_request(
    match_report_password: Annotated[
        str, Header(alias=MATCH_REPORT_PASSWORD_HEADER, min_length=1, max_length=128)
    ],
) -> TokenOut:
    require_match_report_password(match_report_password)
    return issue_match_report_access_token()


@router.get("")
def list_games(session: SessionDependency) -> list[GameOut]:
    return get_games(session)


@router.post(
    "",
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(global_rate_limit("5/minute", "match-report-password"))],
)
def add_match_report(
    report: MatchReportIn,
    session: SessionDependency,
    match_report_token: Annotated[
        str, Header(alias=MATCH_REPORT_TOKEN_HEADER, min_length=1, max_length=4096)
    ],
) -> GameOut:
    require_match_report_access(match_report_token)
    try:
        game = create_match_report(session, report)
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
    except MatchAlreadyReportedError as error:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Game {error.game_id} already has a score",
        ) from error
    return game


def require_match_report_password(password: str) -> None:
    try:
        verify_match_report_password(password)
    except InvalidMatchReportPasswordError as error:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Invalid match report password",
        ) from error
    except MatchReportPasswordNotConfiguredError as error:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Match report password is not configured",
        ) from error


@router.put(
    "/{game_id}",
    summary="Update an existing match report",
    dependencies=[Depends(global_rate_limit("5/minute", "match-report-password"))],
)
def edit_match_report(
    game_id: int,
    report: MatchReportIn,
    session: SessionDependency,
    match_report_token: Annotated[
        str, Header(alias=MATCH_REPORT_TOKEN_HEADER, min_length=1, max_length=4096)
    ],
) -> GameOut:
    require_match_report_access(match_report_token)
    try:
        game = update_match_report(session, game_id, report)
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
    return game


def require_match_report_access(token: str) -> None:
    try:
        verify_match_report_access_token(token)
    except InvalidMatchReportAccessTokenError as error:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Match report access is invalid or expired",
        ) from error
