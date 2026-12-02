from functools import lru_cache
from pathlib import Path
from typing import Annotated, Self

from pydantic import Field, field_validator, model_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=BACKEND_DIR / ".env")

    database_url: str
    site_password: str = Field(min_length=8)
    match_report_password: str | None = Field(default=None, min_length=8)
    jwt_secret: str = Field(min_length=32)
    cors_origins: Annotated[list[str], NoDecode] = ["http://localhost:3000"]

    @field_validator("cors_origins", mode="before")
    @classmethod
    def split_comma_separated_origins(cls, origins: str | list[str]) -> list[str]:
        return (
            [origin.strip() for origin in origins.split(",") if origin.strip()]
            if isinstance(origins, str)
            else origins
        )

    @model_validator(mode="after")
    def require_distinct_match_report_password(self) -> Self:
        if (
            self.match_report_password is not None
            and self.match_report_password == self.site_password
        ):
            raise ValueError("Match report password must differ from site password")
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()
