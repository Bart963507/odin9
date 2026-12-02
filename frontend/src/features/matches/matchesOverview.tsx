import { useSuspenseQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { appearancesQueryOptions } from '#/features/appearances/appearancesQuery'
import { eventsQueryOptions } from '#/features/events/eventsQuery'
import { MatchesTable } from '#/features/matches/components/matchesTable/matchesTable'
import { MatchReportDialog } from '#/features/matches/components/matchReportDialog/matchReportDialog'
import { MatchesOverviewControls } from '#/features/matches/matchesOverviewControls'
import {
  getCompetitions,
  isPlayed,
  sortNewestFirst,
} from '#/features/matches/matches'
import { playersQueryOptions } from '#/features/players/playersQuery'
import type { Game } from '#/features/teamStatistics/gamesQuery'
import classes from './matchesOverview.module.css'

type MatchesOverviewProps = {
  games: Game[]
}

export function MatchesOverview({ games }: MatchesOverviewProps) {
  const [competition, setCompetition] = useState<string | null>(null)
  const [reportDialogOpened, setReportDialogOpened] = useState(false)
  const [editingGame, setEditingGame] = useState<Game | null>(null)
  const { data: players } = useSuspenseQuery(playersQueryOptions)
  const { data: appearances } = useSuspenseQuery(appearancesQueryOptions)
  const { data: events } = useSuspenseQuery(eventsQueryOptions)
  const playedGames = games.filter(isPlayed)
  const visibleGames = sortNewestFirst(playedGames).filter(
    (game) => competition === null || game.competition === competition,
  )
  const unplayedGames = games.filter(
    (game) => game.goalsOdin === null && game.goalsOpponent === null,
  )

  return (
    <main className={classes.overview}>
      <h1 className={classes.title}>Wedstrijden</h1>
      <MatchesOverviewControls
        competitions={getCompetitions(playedGames)}
        competition={competition}
        onCompetitionChange={setCompetition}
        onAddMatch={() => {
          setEditingGame(null)
          setReportDialogOpened(true)
        }}
      />
      {visibleGames.length > 0 ? (
        <MatchesTable
          games={visibleGames}
          onEdit={(game) => {
            setEditingGame(game)
            setReportDialogOpened(true)
          }}
        />
      ) : (
        <p className={classes.emptyState} role="status">
          Geen wedstrijden gevonden.
        </p>
      )}
      <MatchReportDialog
        opened={reportDialogOpened}
        onClose={() => {
          setReportDialogOpened(false)
          setEditingGame(null)
        }}
        games={unplayedGames}
        players={players}
        editingGame={editingGame}
        appearances={appearances}
        events={events}
      />
    </main>
  )
}
