import { z } from 'zod'
import { apiConfig } from '#/config/apiConfig'
import { UnauthorizedError } from '#/features/auth/authErrors'
import type { AuthToken } from '#/features/auth/authToken'
import {
  authorizationHeader,
  matchReportAuthorizationHeader,
} from '#/features/auth/authToken'

const accessTokenResponseSchema = z.object({
  access_token: z.string(),
  token_type: z.literal('bearer'),
  expires_at: z.iso.datetime({ offset: true }),
})

export type MatchReportRequest = {
  game_id: number
  date: string
  home: string
  away: string
  competition: string | null
  goals_odin: number
  goals_opponent: number
  moppie_attendance_player_ids: number[]
  lineup: {
    player_id: number
    started: boolean | null
    minutes_played: number | null
  }[]
  events: {
    player_id: number
    event_type:
      | 'goal'
      | 'own_goal'
      | 'assist'
      | 'yellow_card'
      | 'red_card'
      | 'throwin_failed'
      | 'injury'
      | 'clean_sheet'
    minute: number | null
  }[]
}

export async function verifyMatchReportPassword(
  password: string,
): Promise<AuthToken> {
  const response = await fetch(
    `${apiConfig.games}/verify-match-report-password`,
    {
      method: 'POST',
      headers: {
        ...authorizationHeader(),
        'X-Match-Report-Password': password,
      },
    },
  )

  throwForPasswordVerificationResponse(response)
  if (!response.ok) {
    throw new Error(
      `Wachtwoord controleren mislukt (${response.status}): ${response.statusText}`,
    )
  }
  const tokenResponse = accessTokenResponseSchema.parse(await response.json())
  return {
    token: tokenResponse.access_token,
    expiresAt: tokenResponse.expires_at,
  }
}

export async function postMatchReport(
  matchReport: MatchReportRequest,
): Promise<void> {
  const response = await fetch(apiConfig.games, {
    method: 'POST',
    headers: {
      ...authorizationHeader(),
      ...matchReportAuthorizationHeader(),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(matchReport),
  })

  throwForMatchReportAccessResponse(response)

  if (!response.ok) {
    const details = await response.text()
    throw new Error(
      `Wedstrijdverslag opslaan mislukt (${response.status}): ${details || response.statusText}`,
    )
  }
}

function throwForPasswordVerificationResponse(response: Response): void {
  if (response.status === 401) {
    throw new UnauthorizedError()
  }
  if (response.status === 403) {
    throw new Error('Onjuist wachtwoord voor het wedstrijdverslag.')
  }
  if (response.status === 429) {
    throw new Error('Te veel pogingen. Probeer het over een minuut opnieuw.')
  }
  if (response.status === 503) {
    throw new Error(
      'Het extra wachtwoord is nog niet ingesteld in backend/.env.',
    )
  }
}

function throwForMatchReportAccessResponse(response: Response): void {
  if (response.status === 401) {
    throw new UnauthorizedError()
  }
  if (response.status === 403) {
    throw new Error(
      'Toegang tot wedstrijdverslagen verlopen. Voer het extra wachtwoord opnieuw in.',
    )
  }
  if (response.status === 429) {
    throw new Error('Te veel wijzigingen. Probeer het over een minuut opnieuw.')
  }
  if (response.status === 503) {
    throw new Error(
      'Het extra wachtwoord is nog niet ingesteld in backend/.env.',
    )
  }
}

export async function putMatchReport(
  matchReport: MatchReportRequest,
): Promise<void> {
  const response = await fetch(`${apiConfig.games}/${matchReport.game_id}`, {
    method: 'PUT',
    headers: {
      ...authorizationHeader(),
      ...matchReportAuthorizationHeader(),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(matchReport),
  })

  throwForMatchReportAccessResponse(response)

  if (!response.ok) {
    const details = await response.text()
    throw new Error(
      `Wedstrijdverslag aanpassen mislukt (${response.status}): ${details || response.statusText}`,
    )
  }
}
