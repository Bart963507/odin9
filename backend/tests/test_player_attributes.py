import datetime
import unittest

from fastapi import HTTPException
from pydantic import ValidationError
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.models import Base, DBPlayer
from app.players.players_application import (
    PlayerNotFoundError,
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

    def test_moppie_score_is_limited_to_ninety_nine_in_player_response(self) -> None:
        self.player.moppie_score = 100
        self.session.commit()

        result = get_players(self.session)

        self.assertEqual(result[0].moppie_score, 99)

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
