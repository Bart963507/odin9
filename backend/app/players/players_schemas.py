import datetime
import enum

from pydantic import BaseModel, ConfigDict, Field, field_validator


class PlayerRole(enum.StrEnum):
    GOALKEEPER = "Doelman"
    DEFENDER = "Verdediger"
    MIDFIELDER = "Middenvelder"
    FORWARD = "Aanvaller"


class PlayerOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    first_name: str
    last_name: str
    role: str | None
    position: str | None
    number: int | None
    height_cm: float | None
    weight_kg: float | None
    bmi: float | None
    date_of_birth: datetime.date | None
    age: int | None
    relationship_status: str | None
    hairiness: int | None
    aggression: int | None
    self_control: int | None
    speed: int | None
    third_half_work: int | None
    tackling: int | None
    training_readiness: int | None
    moppie_score: int = 0
    moppie_score_max: int = 0


class PlayerAttributesIn(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    height_cm: float | None = Field(default=None, ge=100, le=250)
    weight_kg: float | None = Field(default=None, ge=20, le=300)
    date_of_birth: datetime.date | None = None
    relationship_status: str | None = Field(default=None, min_length=1, max_length=50)
    hairiness: int | None = Field(default=None, ge=1, le=99)
    aggression: int | None = Field(default=None, ge=1, le=99)
    self_control: int | None = Field(default=None, ge=1, le=99)
    speed: int | None = Field(default=None, ge=1, le=99)
    third_half_work: int | None = Field(default=None, ge=1, le=99)
    tackling: int | None = Field(default=None, ge=1, le=99)
    training_readiness: int | None = Field(default=None, ge=1, le=99)

    @field_validator("date_of_birth")
    @classmethod
    def date_of_birth_must_not_be_in_the_future(
        cls, value: datetime.date | None
    ) -> datetime.date | None:
        if value is not None and value > datetime.date.today():
            raise ValueError("Date of birth cannot be in the future")
        return value


class PlayerIn(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    first_name: str = Field(min_length=1, max_length=100)
    last_name: str = Field(min_length=1, max_length=100)
    role: PlayerRole
    position: str = Field(min_length=1, max_length=50)
    number: int | None = Field(default=None, ge=0, le=99)
