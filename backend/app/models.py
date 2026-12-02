import datetime
import enum

from sqlalchemy import (
    CheckConstraint,
    Enum,
    Float,
    ForeignKey,
    MetaData,
    String,
    UniqueConstraint,
)
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship

NAMING_CONVENTION = {
    "ix": "ix_%(column_0_label)s",
    "uq": "uq_%(table_name)s_%(column_0_name)s",
    "ck": "ck_%(table_name)s_%(constraint_name)s",
    "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
    "pk": "pk_%(table_name)s",
}


class Base(DeclarativeBase):
    metadata = MetaData(naming_convention=NAMING_CONVENTION)


class EventType(enum.Enum):
    GOAL = "goal"
    OWN_GOAL = "own_goal"
    ASSIST = "assist"
    YELLOW_CARD = "yellow_card"
    RED_CARD = "red_card"
    THROWIN_FAILED = "throwin_failed"
    INJURY = "injury"
    CLEAN_SHEET = "clean_sheet"


class DBPlayer(Base):
    __tablename__ = "players"

    id: Mapped[int] = mapped_column(primary_key=True)
    first_name: Mapped[str] = mapped_column(String(100))
    last_name: Mapped[str] = mapped_column(String(100))
    role: Mapped[str | None] = mapped_column(String(50))
    position: Mapped[str | None] = mapped_column(String(50))
    number: Mapped[int | None]
    height_cm: Mapped[float | None] = mapped_column(Float)
    weight_kg: Mapped[float | None] = mapped_column(Float)
    legacy_age: Mapped[int | None] = mapped_column("age")
    date_of_birth: Mapped[datetime.date | None]
    relationship_status: Mapped[str | None] = mapped_column(String(50))
    hairiness: Mapped[int | None]
    aggression: Mapped[int | None]
    self_control: Mapped[int | None]
    speed: Mapped[int | None]
    third_half_work: Mapped[int | None]
    tackling: Mapped[int | None]
    training_readiness: Mapped[int | None]
    moppie_score: Mapped[int | None]

    appearances: Mapped[list[DBAppearance]] = relationship(back_populates="player")
    events: Mapped[list[DBGameEvent]] = relationship(back_populates="player")
    moppie_attendances: Mapped[list[DBMoppieAttendance]] = relationship(
        back_populates="player", cascade="all, delete-orphan"
    )

    __table_args__ = (
        CheckConstraint(
            "hairiness BETWEEN 1 AND 99 "
            "AND aggression BETWEEN 1 AND 99 "
            "AND self_control BETWEEN 1 AND 99 "
            "AND speed BETWEEN 1 AND 99 "
            "AND third_half_work BETWEEN 1 AND 99 "
            "AND tackling BETWEEN 1 AND 99 "
            "AND training_readiness BETWEEN 1 AND 99",
            name="ratings_1_to_99",
        ),
    )

    @property
    def bmi(self) -> float | None:
        height_cm = self.height_cm
        weight_kg = self.weight_kg
        height_m = height_cm / 100 if height_cm is not None else 0
        return (
            round(weight_kg / (height_m * height_m), 1)
            if height_cm is not None and weight_kg is not None and not (height_cm <= 0)
            else None
        )

    @property
    def age(self) -> int | None:
        today = datetime.date.today()
        date_of_birth = self.date_of_birth
        return (
            today.year
            - date_of_birth.year
            - ((today.month, today.day) < (date_of_birth.month, date_of_birth.day))
            if date_of_birth is not None and date_of_birth <= today
            else None
        )


class DBGame(Base):
    __tablename__ = "games"

    id: Mapped[int] = mapped_column(primary_key=True)
    date: Mapped[datetime.date] = mapped_column(index=True)
    home: Mapped[str] = mapped_column(String(100))
    away: Mapped[str] = mapped_column(String(100))
    competition: Mapped[str | None] = mapped_column(String(100))
    goals_odin: Mapped[int | None]
    goals_opponent: Mapped[int | None]

    appearances: Mapped[list[DBAppearance]] = relationship(
        back_populates="game", cascade="all, delete-orphan"
    )
    events: Mapped[list[DBGameEvent]] = relationship(
        back_populates="game", cascade="all, delete-orphan"
    )
    moppie_attendances: Mapped[list[DBMoppieAttendance]] = relationship(
        back_populates="game", cascade="all, delete-orphan"
    )

    __table_args__ = (
        CheckConstraint("goals_odin >= 0 AND goals_opponent >= 0", name="goals_nonneg"),
    )

    @property
    def moppie_attendance_player_ids(self) -> list[int]:
        return sorted(attendance.player_id for attendance in self.moppie_attendances)


class DBAppearance(Base):
    __tablename__ = "appearances"

    id: Mapped[int] = mapped_column(primary_key=True)
    game_id: Mapped[int] = mapped_column(
        ForeignKey("games.id", ondelete="CASCADE"), index=True
    )
    player_id: Mapped[int] = mapped_column(
        ForeignKey("players.id", ondelete="CASCADE"), index=True
    )
    started: Mapped[bool | None]
    minutes_played: Mapped[int | None]

    game: Mapped[DBGame] = relationship(back_populates="appearances")
    player: Mapped[DBPlayer] = relationship(back_populates="appearances")

    __table_args__ = (
        UniqueConstraint("game_id", "player_id", name="uq_appearances_game_player"),
    )


class DBMoppieAttendance(Base):
    __tablename__ = "moppie_attendances"

    id: Mapped[int] = mapped_column(primary_key=True)
    game_id: Mapped[int] = mapped_column(
        ForeignKey("games.id", ondelete="CASCADE"), index=True
    )
    player_id: Mapped[int] = mapped_column(
        ForeignKey("players.id", ondelete="CASCADE"), index=True
    )

    game: Mapped[DBGame] = relationship(back_populates="moppie_attendances")
    player: Mapped[DBPlayer] = relationship(back_populates="moppie_attendances")

    __table_args__ = (
        UniqueConstraint(
            "game_id", "player_id", name="uq_moppie_attendances_game_player"
        ),
    )


class DBGameEvent(Base):
    __tablename__ = "events"

    id: Mapped[int] = mapped_column(primary_key=True)
    game_id: Mapped[int] = mapped_column(
        ForeignKey("games.id", ondelete="CASCADE"), index=True
    )
    player_id: Mapped[int] = mapped_column(
        ForeignKey("players.id", ondelete="CASCADE"), index=True
    )
    event_type: Mapped[EventType] = mapped_column(
        Enum(
            EventType,
            name="event_type",
            values_callable=lambda members: [member.value for member in members],
        )
    )
    minute: Mapped[int | None]

    game: Mapped[DBGame] = relationship(back_populates="events")
    player: Mapped[DBPlayer] = relationship(back_populates="events")
