import { apiConfig } from '#/config/apiConfig'
import { UnauthorizedError } from '#/features/auth/authErrors'
import { authorizationHeader } from '#/features/auth/authToken'

export type MatchReportRequest = {
  game_id: number
  date: string
  home: string
  away: string
  competition: string | null
  goals_odin: number
  goals_opponent: number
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

export async function postMatchReport(
  matchReport: MatchReportRequest,
): Promise<void> {
  const response = await fetch(apiConfig.games, {
    method: 'POST',
    headers: {
      ...authorizationHeader(),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(matchReport),
  })

  if (response.status === 401) {
    throw new UnauthorizedError()
  }

  if (!response.ok) {
    const details = await response.text()
    throw new Error(
      `Wedstrijdverslag opslaan mislukt (${response.status}): ${details || response.statusText}`,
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
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(matchReport),
  })

  if (response.status === 401) {
    throw new UnauthorizedError()
  }

  if (!response.ok) {
    const details = await response.text()
    throw new Error(
      `Wedstrijdverslag aanpassen mislukt (${response.status}): ${details || response.statusText}`,
    )
  }
}
