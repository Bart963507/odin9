import hmac

from sqlalchemy.orm import Session

from app.config import get_settings
from app.games.games_repository import (
    insert_game,
    select_game_by_id,
    select_games_ordered_by_date,
)
from app.games.games_schemas import GameOut, MatchReportIn
from app.models import (
    DBAppearance,
    DBGame,
    DBGameEvent,
    DBMoppieAttendance,
    EventType,
)
from app.players.players_repository import (
    select_existing_player_ids,
    select_player_by_id,
)

CLEAN_SHEET_PLAYER_ID = 3


class UnknownPlayersError(Exception):
    def __init__(self, player_ids: list[int]) -> None:
        super().__init__(f"Unknown player ids: {player_ids}")
        self.player_ids = player_ids


class UnknownGameError(Exception):
    def __init__(self, game_id: int) -> None:
        super().__init__(f"Unknown game id: {game_id}")
        self.game_id = game_id


class MatchAlreadyReportedError(Exception):
    def __init__(self, game_id: int) -> None:
        super().__init__(f"Game {game_id} already has a score")
        self.game_id = game_id


class FixtureMismatchError(Exception):
    pass


class InvalidMatchReportPasswordError(Exception):
    pass


class MatchReportPasswordNotConfiguredError(Exception):
    pass


def verify_match_report_password(password: str) -> None:
    expected_password = get_settings().match_report_password
    if expected_password is None:
        raise MatchReportPasswordNotConfiguredError
    if not hmac.compare_digest(password.encode(), expected_password.encode()):
        raise InvalidMatchReportPasswordError


def get_games(session: Session) -> list[GameOut]:
    return [
        GameOut.model_validate(db_game)
        for db_game in select_games_ordered_by_date(session)
    ]


def create_match_report(session: Session, report: MatchReportIn) -> GameOut:
    unknown_player_ids = find_unknown_player_ids(session, report)
    if unknown_player_ids:
        raise UnknownPlayersError(unknown_player_ids)

    previous_moppie_attendance_ids: set[int] = set()
    if report.game_id is None:
        db_game = insert_game(session, to_db_game(report))
    else:
        existing_game = select_game_by_id(session, report.game_id)
        if existing_game is None:
            raise UnknownGameError(report.game_id)
        if (
            existing_game.goals_odin is not None
            or existing_game.goals_opponent is not None
        ):
            raise MatchAlreadyReportedError(report.game_id)
        if (existing_game.date, existing_game.home, existing_game.away) != (
            report.date,
            report.home,
            report.away,
        ):
            raise FixtureMismatchError("Match report does not match the selected game")

        db_game = existing_game
        previous_moppie_attendance_ids = set(db_game.moppie_attendance_player_ids)
        db_game.goals_odin = report.goals_odin
        db_game.goals_opponent = report.goals_opponent
        db_game.appearances.extend(to_db_appearances(report))
        db_game.events.extend(to_db_events(report))
        db_game.moppie_attendances.extend(to_db_moppie_attendances(report))

    update_moppie_scores(
        session,
        previous_moppie_attendance_ids,
        set(report.moppie_attendance_player_ids),
    )
    session.commit()
    return GameOut.model_validate(db_game)


def update_match_report(
    session: Session, game_id: int, report: MatchReportIn
) -> GameOut:
    if report.game_id != game_id:
        raise FixtureMismatchError("Match report id does not match the URL")

    unknown_player_ids = find_unknown_player_ids(session, report)
    if unknown_player_ids:
        raise UnknownPlayersError(unknown_player_ids)

    db_game = select_game_by_id(session, game_id)
    if db_game is None:
        raise UnknownGameError(game_id)
    if (db_game.date, db_game.home, db_game.away) != (
        report.date,
        report.home,
        report.away,
    ):
        raise FixtureMismatchError("Match report does not match the selected game")

    db_game.goals_odin = report.goals_odin
    db_game.goals_opponent = report.goals_opponent
    previous_moppie_attendance_ids = set(db_game.moppie_attendance_player_ids)
    db_game.appearances.clear()
    db_game.events.clear()
    db_game.moppie_attendances.clear()
    session.flush()
    db_game.appearances = to_db_appearances(report)
    db_game.events = to_db_events(report)
    db_game.moppie_attendances = to_db_moppie_attendances(report)
    update_moppie_scores(
        session,
        previous_moppie_attendance_ids,
        set(report.moppie_attendance_player_ids),
    )
    session.commit()
    return GameOut.model_validate(db_game)


def find_unknown_player_ids(session: Session, report: MatchReportIn) -> list[int]:
    referenced_player_ids = {entry.player_id for entry in report.lineup}
    referenced_player_ids.update(report.moppie_attendance_player_ids)
    existing_player_ids = select_existing_player_ids(session, referenced_player_ids)
    return sorted(referenced_player_ids - existing_player_ids)


def to_db_game(report: MatchReportIn) -> DBGame:
    return DBGame(
        date=report.date,
        home=report.home,
        away=report.away,
        competition=report.competition,
        goals_odin=report.goals_odin,
        goals_opponent=report.goals_opponent,
        appearances=to_db_appearances(report),
        events=to_db_events(report),
        moppie_attendances=to_db_moppie_attendances(report),
    )


def to_db_appearances(report: MatchReportIn) -> list[DBAppearance]:
    return [
        DBAppearance(
            player_id=entry.player_id,
            started=entry.started,
            minutes_played=entry.minutes_played,
        )
        for entry in report.lineup
    ]


def to_db_events(report: MatchReportIn) -> list[DBGameEvent]:
    events = [
        DBGameEvent(
            player_id=event.player_id,
            event_type=event.event_type,
            minute=event.minute,
        )
        for event in report.events
        if event.event_type != EventType.CLEAN_SHEET
    ]
    if report.goals_opponent == 0 and any(
        entry.player_id == CLEAN_SHEET_PLAYER_ID for entry in report.lineup
    ):
        events.append(
            DBGameEvent(
                player_id=CLEAN_SHEET_PLAYER_ID,
                event_type=EventType.CLEAN_SHEET,
                minute=None,
            )
        )
    return events


def to_db_moppie_attendances(
    report: MatchReportIn,
) -> list[DBMoppieAttendance]:
    return [
        DBMoppieAttendance(player_id=player_id)
        for player_id in report.moppie_attendance_player_ids
    ]


def update_moppie_scores(
    session: Session,
    previous_player_ids: set[int],
    current_player_ids: set[int],
) -> None:
    for player_id in previous_player_ids | current_player_ids:
        score_change = int(player_id in current_player_ids) - int(
            player_id in previous_player_ids
        )
        if score_change == 0:
            continue

        db_player = select_player_by_id(session, player_id)
        if db_player is None:
            raise UnknownPlayersError([player_id])

        next_score = (db_player.moppie_score or 0) + score_change
        db_player.moppie_score = next_score if next_score > 0 else None
