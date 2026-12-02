import datetime
import unittest
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

from pydantic import ValidationError
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.auth.auth_application import (
    InvalidTokenError as InvalidSiteTokenError,
)
from app.auth.auth_application import (
    verify_token,
)
from app.config import Settings
from app.games.games_application import (
    FixtureMismatchError,
    InvalidMatchReportPasswordError,
    MatchAlreadyReportedError,
    MatchReportPasswordNotConfiguredError,
    UnknownGameError,
    UnknownPlayersError,
    create_match_report,
    update_match_report,
    verify_match_report_password,
)
from app.games.games_schemas import LineupEntryIn, MatchEventIn, MatchReportIn
from app.games.match_report_access import (
    issue_match_report_access_token,
    verify_match_report_access_token,
)
from app.models import Base, DBAppearance, DBGame, DBGameEvent, DBPlayer, EventType
from app.stats.stats_application import get_player_stats


class CreateMatchReportTests(unittest.TestCase):
    def setUp(self) -> None:
        self.engine = create_engine("sqlite+pysqlite:///:memory:")
        Base.metadata.create_all(self.engine)
        self.session = Session(self.engine)
        self.player = DBPlayer(
            id=3,
            first_name="Bram",
            last_name="Krijger",
            role="Doelman",
            position="Keeper",
            number=1,
        )
        self.game = DBGame(
            date=datetime.date(2026, 11, 1),
            home="Odin",
            away="Sterrenwijk",
            competition="League",
            goals_odin=None,
            goals_opponent=None,
        )
        self.session.add_all([self.player, self.game])
        self.session.commit()

    def tearDown(self) -> None:
        self.session.close()
        self.engine.dispose()

    def test_fills_existing_fixture_with_score_lineup_and_events(self) -> None:
        report = self.make_report(
            game_id=self.game.id,
            goals_odin=2,
            goals_opponent=0,
            events=[
                MatchEventIn(player_id=3, event_type=EventType.GOAL),
                MatchEventIn(player_id=3, event_type=EventType.GOAL),
                MatchEventIn(player_id=3, event_type=EventType.CLEAN_SHEET),
            ],
        )

        result = create_match_report(self.session, report)
        filled_game = self.session.get(DBGame, self.game.id)

        self.assertEqual(result.id, self.game.id)
        self.assertEqual((result.goals_odin, result.goals_opponent), (2, 0))
        self.assertIsNotNone(filled_game)
        assert filled_game is not None
        self.assertEqual(len(filled_game.appearances), 1)
        self.assertEqual(len(filled_game.events), 3)
        stats = get_player_stats(self.session)
        self.assertEqual(stats[0].goals, 2)
        self.assertEqual(stats[0].clean_sheets, 1)

    def test_persists_assist_without_a_team_goal_event(self) -> None:
        assister = DBPlayer(
            id=4,
            first_name="Jesse",
            last_name="Dijkstra",
            role="Middenvelder",
            position="Middenvelder",
            number=12,
        )
        self.session.add(assister)
        self.session.commit()

        report = self.make_report(
            game_id=self.game.id,
            goals_odin=1,
            goals_opponent=0,
            lineup=[
                LineupEntryIn(player_id=self.player.id),
                LineupEntryIn(player_id=assister.id),
            ],
            events=[
                MatchEventIn(
                    player_id=assister.id,
                    event_type=EventType.ASSIST,
                )
            ],
        )

        create_match_report(self.session, report)

        game_events = (
            self.session.query(DBGameEvent)
            .filter_by(game_id=self.game.id)
            .order_by(DBGameEvent.id)
        )
        self.assertEqual(
            [(event.player_id, event.event_type) for event in game_events],
            [
                (assister.id, EventType.ASSIST),
                (self.player.id, EventType.CLEAN_SHEET),
            ],
        )
        stats = {stat.player_id: stat for stat in get_player_stats(self.session)}
        self.assertEqual(stats[assister.id].goals, 0)
        self.assertEqual(stats[assister.id].assists, 1)

    def test_rejects_a_fixture_that_already_has_a_score(self) -> None:
        self.game.goals_odin = 1
        self.game.goals_opponent = 0
        self.session.commit()

        with self.assertRaises(MatchAlreadyReportedError):
            create_match_report(
                self.session,
                self.make_report(
                    game_id=self.game.id,
                    goals_odin=1,
                    goals_opponent=0,
                ),
            )

    def test_rejects_unknown_fixture_id(self) -> None:
        with self.assertRaises(UnknownGameError):
            create_match_report(
                self.session,
                self.make_report(
                    game_id=999,
                    goals_odin=1,
                    goals_opponent=0,
                ),
            )

    def test_edit_replaces_previous_lineup_and_events(self) -> None:
        player2 = DBPlayer(
            id=4,
            first_name="Test",
            last_name="Player",
            role="Verdediger",
            position="Verdediger",
            number=4,
        )
        self.game.goals_odin = 1
        self.game.goals_opponent = 1
        self.game.appearances.append(
            DBAppearance(
                player_id=self.player.id,
                started=True,
                minutes_played=90,
            )
        )
        self.game.events.append(
            DBGameEvent(
                player_id=self.player.id,
                event_type=EventType.YELLOW_CARD,
                minute=45,
            )
        )
        self.session.add(player2)
        self.session.commit()

        report = self.make_report(
            game_id=self.game.id,
            goals_odin=2,
            goals_opponent=0,
            lineup=[
                LineupEntryIn(
                    player_id=self.player.id,
                    started=True,
                    minutes_played=70,
                ),
                LineupEntryIn(
                    player_id=player2.id,
                    started=False,
                    minutes_played=20,
                ),
            ],
            events=[
                MatchEventIn(
                    player_id=self.player.id,
                    event_type=EventType.GOAL,
                    minute=25,
                ),
                MatchEventIn(
                    player_id=player2.id,
                    event_type=EventType.OWN_GOAL,
                    minute=10,
                ),
            ],
        )

        updated = update_match_report(self.session, self.game.id, report)
        self.session.refresh(self.game)
        self.assertEqual((updated.goals_odin, updated.goals_opponent), (2, 0))
        self.assertEqual(
            {
                appearance.player_id: appearance.started
                for appearance in self.game.appearances
            },
            {self.player.id: True, player2.id: False},
        )
        self.assertEqual(
            [(event.player_id, event.event_type) for event in self.game.events],
            [
                (self.player.id, EventType.GOAL),
                (player2.id, EventType.OWN_GOAL),
                (self.player.id, EventType.CLEAN_SHEET),
            ],
        )
        stats = {stat.player_id: stat for stat in get_player_stats(self.session)}
        self.assertEqual(stats[self.player.id].goals, 1)
        self.assertEqual(stats[player2.id].own_goals, 1)

    def test_edit_reassigns_clean_sheet_to_bram_not_shirt_number_one(self) -> None:
        jorian = DBPlayer(
            id=1,
            first_name="Jorian",
            last_name="Oorburg",
            role="Doelman",
            position="Keeper",
            number=23,
        )
        self.game.date = datetime.date(2026, 10, 24)
        self.game.home = "Sterrentwijk"
        self.game.away = "Odin"
        self.game.goals_odin = 1
        self.game.goals_opponent = 0
        self.game.appearances.extend(
            [
                DBAppearance(
                    player_id=self.player.id,
                    started=True,
                    minutes_played=90,
                ),
                DBAppearance(
                    player_id=jorian.id,
                    started=False,
                    minutes_played=0,
                ),
            ]
        )
        self.game.events.append(
            DBGameEvent(
                player_id=jorian.id,
                event_type=EventType.CLEAN_SHEET,
                minute=None,
            )
        )
        self.session.add(jorian)
        self.session.commit()

        report = self.make_report(
            game_id=self.game.id,
            goals_odin=1,
            goals_opponent=0,
            lineup=[
                LineupEntryIn(player_id=self.player.id),
                LineupEntryIn(player_id=jorian.id),
            ],
            events=[
                MatchEventIn(
                    player_id=jorian.id,
                    event_type=EventType.CLEAN_SHEET,
                )
            ],
        )

        update_match_report(self.session, self.game.id, report)

        clean_sheets = self.session.query(DBGameEvent).filter_by(
            game_id=self.game.id,
            event_type=EventType.CLEAN_SHEET,
        )
        self.assertEqual(
            [(event.player_id, event.event_type) for event in clean_sheets],
            [(self.player.id, EventType.CLEAN_SHEET)],
        )

    def test_moppie_attendance_counts_once_and_can_be_removed(self) -> None:
        supporter_player = DBPlayer(
            id=5,
            first_name="Supporter",
            last_name="Player",
            role="Aanvaller",
            position="Aanvaller",
            number=9,
        )
        self.session.add(supporter_player)
        self.session.commit()

        report = self.make_report(
            game_id=self.game.id,
            goals_odin=1,
            goals_opponent=0,
            moppie_attendance_player_ids=[supporter_player.id],
        )
        create_match_report(self.session, report)

        self.assertEqual(supporter_player.moppie_score, 1)
        self.assertEqual(self.game.moppie_attendance_player_ids, [supporter_player.id])
        self.assertNotIn(
            supporter_player.id,
            [appearance.player_id for appearance in self.game.appearances],
        )

        update_match_report(self.session, self.game.id, report)
        self.assertEqual(supporter_player.moppie_score, 1)

        report_without_attendance = self.make_report(
            game_id=self.game.id,
            goals_odin=1,
            goals_opponent=0,
            moppie_attendance_player_ids=[],
        )
        update_match_report(self.session, self.game.id, report_without_attendance)
        self.assertIsNone(supporter_player.moppie_score)

    def test_rejects_unknown_moppie_attendance_player(self) -> None:
        with self.assertRaises(UnknownPlayersError):
            create_match_report(
                self.session,
                self.make_report(
                    game_id=self.game.id,
                    goals_odin=1,
                    goals_opponent=0,
                    moppie_attendance_player_ids=[999],
                ),
            )

    def test_edit_rejects_mismatched_game_id(self) -> None:
        with self.assertRaises(FixtureMismatchError):
            update_match_report(
                self.session,
                self.game.id,
                self.make_report(
                    game_id=999,
                    goals_odin=1,
                    goals_opponent=0,
                ),
            )

    def make_report(
        self,
        *,
        game_id: int,
        goals_odin: int,
        goals_opponent: int,
        events: list[MatchEventIn] | None = None,
        lineup: list[LineupEntryIn] | None = None,
        moppie_attendance_player_ids: list[int] | None = None,
    ) -> MatchReportIn:
        return MatchReportIn(
            game_id=game_id,
            date=self.game.date,
            home=self.game.home,
            away=self.game.away,
            competition=self.game.competition,
            goals_odin=goals_odin,
            goals_opponent=goals_opponent,
            lineup=lineup or [LineupEntryIn(player_id=self.player.id)],
            events=events or [],
            moppie_attendance_player_ids=moppie_attendance_player_ids or [],
        )


class MatchReportPasswordTests(unittest.TestCase):
    def test_settings_reject_the_site_password_as_the_extra_password(self) -> None:
        with self.assertRaises(ValidationError):
            Settings(
                database_url="sqlite+pysqlite:///:memory:",
                site_password="site-password",
                match_report_password="site-password",
                jwt_secret="secret-value-that-is-at-least-thirty-two-characters",
            )

    @patch("app.games.games_application.get_settings")
    def test_accepts_the_configured_password(self, get_settings: MagicMock) -> None:
        get_settings.return_value = SimpleNamespace(
            match_report_password="distinct-extra-password"
        )

        verify_match_report_password("distinct-extra-password")

    @patch("app.games.games_application.get_settings")
    def test_rejects_an_incorrect_password(self, get_settings: MagicMock) -> None:
        get_settings.return_value = SimpleNamespace(
            match_report_password="distinct-extra-password"
        )

        with self.assertRaises(InvalidMatchReportPasswordError):
            verify_match_report_password("wrong-password")

    @patch("app.games.games_application.get_settings")
    def test_reports_when_no_password_is_configured(
        self, get_settings: MagicMock
    ) -> None:
        get_settings.return_value = SimpleNamespace(match_report_password=None)

        with self.assertRaises(MatchReportPasswordNotConfiguredError):
            verify_match_report_password("some-password")

    @patch("app.auth.auth_application.get_settings")
    @patch("app.games.match_report_access.get_settings")
    def test_scoped_access_token_is_not_a_site_login_token(
        self,
        report_settings: MagicMock,
        site_settings: MagicMock,
    ) -> None:
        settings = SimpleNamespace(jwt_secret="a-site-secret-with-at-least-32-chars")
        report_settings.return_value = settings
        site_settings.return_value = settings
        access_token = issue_match_report_access_token()

        verify_match_report_access_token(access_token.access_token)
        with self.assertRaises(InvalidSiteTokenError):
            verify_token(access_token.access_token)


if __name__ == "__main__":
    unittest.main()
