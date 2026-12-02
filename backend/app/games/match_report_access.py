import datetime

import jwt

from app.auth.auth_application import TOKEN_ALGORITHM, TOKEN_LIFETIME
from app.auth.auth_schemas import TokenOut
from app.config import get_settings

MATCH_REPORT_TOKEN_SCOPE = "match_report"


class InvalidMatchReportAccessTokenError(Exception):
    pass


def issue_match_report_access_token() -> TokenOut:
    expires_at = datetime.datetime.now(datetime.UTC) + TOKEN_LIFETIME
    access_token = jwt.encode(
        {"exp": expires_at, "scope": MATCH_REPORT_TOKEN_SCOPE},
        match_report_token_secret(),
        algorithm=TOKEN_ALGORITHM,
    )
    return TokenOut(access_token=access_token, expires_at=expires_at)


def verify_match_report_access_token(token: str) -> None:
    try:
        claims = jwt.decode(
            token,
            match_report_token_secret(),
            algorithms=[TOKEN_ALGORITHM],
            options={"require": ["exp"]},
        )
    except jwt.InvalidTokenError as error:
        raise InvalidMatchReportAccessTokenError from error
    if claims.get("scope") != MATCH_REPORT_TOKEN_SCOPE:
        raise InvalidMatchReportAccessTokenError


def match_report_token_secret() -> str:
    return f"{get_settings().jwt_secret}:match-report-access"
