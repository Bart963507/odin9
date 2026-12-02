import datetime
import unittest

from fastapi import HTTPException
from pydantic import ValidationError
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.models import Base, DBGame, DBMoppieAttendance, DBPlayer
from app.players.players_application import (
    PlayerNotFoundError,
    current_season_dates,
    get_players,
    update_player_attributes,
)
from app.players.players_schemas import PlayerAttributesIn
from app.players.players_views import edit_player_attributes


class PlayerAttributesTests(unittest.TestCase):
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
        self.session.add(self.player)
        self.session.commit()

    def tearDown(self) -> None:
        self.session.close()
        self.engine.dispose()

    def test_saves_attributes_and_calculates_bmi(self) -> None:
        today = datetime.date.today()
        date_of_birth = datetime.date(today.year - 24, today.month, today.day)
        result = update_player_attributes(
            self.session,
            self.player.id,
            PlayerAttributesIn(
                height_cm=181,
                weight_kg=78,
                date_of_birth=date_of_birth,
                relationship_status="Single",
                hairiness=4,
                aggression=3,
                self_control=3,
                speed=99,
                third_half_work=74,
                tackling=88,
                training_readiness=42,
            ),
        )

        self.assertEqual(result.height_cm, 181)
        self.assertEqual(result.weight_kg, 78)
        self.assertEqual(result.bmi, 23.8)
        self.assertEqual(result.date_of_birth, date_of_birth)
        self.assertEqual(result.age, 24)
        self.assertEqual(result.speed, 99)
        self.assertEqual(result.third_half_work, 74)
        saved_player = self.session.get(DBPlayer, self.player.id)
        self.assertIsNotNone(saved_player)
        assert saved_player is not None
        self.assertEqual(saved_player.date_of_birth, date_of_birth)

    def test_rejects_a_date_of_birth_in_the_future(self) -> None:
        with self.assertRaises(ValidationError):
            PlayerAttributesIn(
                date_of_birth=datetime.date.today() + datetime.timedelta(days=1)
            )

    def test_rejects_an_unknown_player(self) -> None:
        with self.assertRaises(PlayerNotFoundError):
            update_player_attributes(
                self.session,
                999,
                PlayerAttributesIn(),
            )

    def test_rating_values_must_be_between_one_and_ninety_nine(self) -> None:
        with self.assertRaises(ValidationError):
            PlayerAttributesIn(hairiness=0)

        with self.assertRaises(ValidationError):
            PlayerAttributesIn(aggression=100)

    def test_moppie_score_uses_season_attendances_and_played_match_count(self) -> None:
        today = datetime.date.today()
        season_start, _ = current_season_dates(today)
        played_with_attendance = DBGame(
            date=today,
            home="Odin",
            away="Opponent A",
            competition="League",
            goals_odin=1,
            goals_opponent=0,
        )
        played_without_attendance = DBGame(
            date=today,
            home="Odin",
            away="Opponent B",
            competition="League",
            goals_odin=0,
            goals_opponent=0,
        )
        unplayed_fixture = DBGame(
            date=today,
            home="Odin",
            away="Opponent C",
            competition="League",
            goals_odin=None,
            goals_opponent=None,
        )
        previous_season_game = DBGame(
            date=season_start - datetime.timedelta(days=1),
            home="Odin",
            away="Opponent D",
            competition="League",
            goals_odin=2,
            goals_opponent=1,
        )
        additional_played_games = [
            DBGame(
                date=today,
                home="Odin",
                away=f"Opponent {index}",
                competition="League",
                goals_odin=1,
                goals_opponent=0,
            )
            for index in range(99)
        ]
        self.session.add_all(
            [
                played_with_attendance,
                played_without_attendance,
                unplayed_fixture,
                previous_season_game,
                *additional_played_games,
            ]
        )
        self.session.commit()
        self.session.add_all(
            [
                DBMoppieAttendance(
                    game_id=played_with_attendance.id,
                    player_id=self.player.id,
                ),
                DBMoppieAttendance(
                    game_id=previous_season_game.id,
                    player_id=self.player.id,
                ),
                *[
                    DBMoppieAttendance(
                        game_id=game.id,
                        player_id=self.player.id,
                    )
                    for game in additional_played_games
                ],
            ]
        )
        self.session.commit()

        result = get_players(self.session)

        self.assertEqual(result[0].moppie_score, 100)
        self.assertEqual(result[0].moppie_score_max, 101)

    def test_current_season_runs_from_july_through_june(self) -> None:
        self.assertEqual(
            current_season_dates(datetime.date(2027, 6, 30)),
            (datetime.date(2026, 7, 1), datetime.date(2027, 7, 1)),
        )
        self.assertEqual(
            current_season_dates(datetime.date(2027, 7, 1)),
            (datetime.date(2027, 7, 1), datetime.date(2028, 7, 1)),
        )

    def test_attribute_update_requires_match_report_access(self) -> None:
        for token in (None, "invalid"):
            with self.subTest(token=token), self.assertRaises(HTTPException) as error:
                edit_player_attributes(
                    self.player.id,
                    PlayerAttributesIn(),
                    self.session,
                    match_report_token=token,
                )

            self.assertEqual(error.exception.status_code, 403)


if __name__ == "__main__":
    unittest.main()
