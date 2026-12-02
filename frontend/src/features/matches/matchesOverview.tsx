import { useSuspenseQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { appearancesQueryOptions } from '#/features/appearances/appearancesQuery'
import {
  readValidMatchReportAccessToken,
  saveMatchReportAccessToken,
} from '#/features/auth/authToken'
import { eventsQueryOptions } from '#/features/events/eventsQuery'
import { MatchesTable } from '#/features/matches/components/matchesTable/matchesTable'
import { MatchReportDialog } from '#/features/matches/components/matchReportDialog/matchReportDialog'
import { MatchReportPasswordDialog } from '#/features/matches/components/matchReportPasswordDialog/matchReportPasswordDialog'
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
  const [passwordDialogOpened, setPasswordDialogOpened] = useState(false)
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

  function openMatchReport(game: Game | null) {
    setEditingGame(game)
    if (readValidMatchReportAccessToken() !== null) {
      setReportDialogOpened(true)
    } else {
      setPasswordDialogOpened(true)
    }
  }

  return (
    <main className={classes.overview}>
      <h1 className={classes.title}>Wedstrijden</h1>
      <MatchesOverviewControls
        competitions={getCompetitions(playedGames)}
        competition={competition}
        onCompetitionChange={setCompetition}
        onAddMatch={() => openMatchReport(null)}
      />
      {visibleGames.length > 0 ? (
        <MatchesTable games={visibleGames} onEdit={openMatchReport} />
      ) : (
        <p className={classes.emptyState} role="status">
          Geen wedstrijden gevonden.
        </p>
      )}
      <MatchReportPasswordDialog
        opened={passwordDialogOpened}
        onClose={() => {
          setPasswordDialogOpened(false)
          setEditingGame(null)
        }}
        onVerified={(accessToken) => {
          saveMatchReportAccessToken(accessToken)
          setPasswordDialogOpened(false)
          setReportDialogOpened(true)
        }}
      />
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
