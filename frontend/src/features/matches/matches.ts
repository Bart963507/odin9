import type { EventType } from '#/features/events/eventsQuery'
import type { Game } from '#/features/teamStatistics/gamesQuery'
import { gameResults } from '#/features/teamStatistics/teamStatistics'
import type { GameResult } from '#/features/teamStatistics/teamStatistics'

export const eventTypeLabels = {
  goal: 'Doelpunt',
  own_goal: 'Eigen doelpunt',
  assist: 'Assist',
  yellow_card: 'Gele kaart',
  red_card: 'Rode kaart',
  throwin_failed: 'Mislukte inworp',
  injury: 'Blessure',
  clean_sheet: 'Proper laken',
} satisfies Record<EventType, string>

export function isPlayed(game: Game): boolean {
  return game.goalsOdin !== null && game.goalsOpponent !== null
}

export function sortNewestFirst(games: Game[]): Game[] {
  return [...games].sort(
    (left, right) => right.date.localeCompare(left.date) || right.id - left.id,
  )
}

export function getCompetitions(games: Game[]): string[] {
  const competitions = games
    .map((game) => game.competition)
    .filter((competition) => competition !== null)

  return [...new Set(competitions)].sort((left, right) =>
    left.localeCompare(right, 'nl'),
  )
}

export function getMatchResult(game: Game): GameResult | null {
  return game.goalsOdin === null || game.goalsOpponent === null
    ? null
    : game.goalsOdin > game.goalsOpponent
      ? gameResults.win
      : game.goalsOdin === game.goalsOpponent
        ? gameResults.draw
        : gameResults.loss
}

export function formatScore(game: Game): string {
  return game.goalsOdin === null || game.goalsOpponent === null
    ? '–'
    : isOdinAwayTeam(game)
      ? `${game.goalsOpponent}–${game.goalsOdin}`
      : `${game.goalsOdin}–${game.goalsOpponent}`
}

export function formatMatchDate(date: string): string {
  return new Date(date).toLocaleDateString('nl-NL', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function isOdinAwayTeam(game: Game): boolean {
  return !isOdinTeamName(game.home) && isOdinTeamName(game.away)
}

export function isOdinTeamName(teamName: string): boolean {
  return teamName.toLowerCase().includes('odin')
}
