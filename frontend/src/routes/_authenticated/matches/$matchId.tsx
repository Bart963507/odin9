import { Alert, Loader, Text } from '@mantine/core'
import { useSuspenseQueries } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { appearancesQueryOptions } from '#/features/appearances/appearancesQuery'
import { eventsQueryOptions } from '#/features/events/eventsQuery'
import { MatchDetail } from '#/features/matches/matchDetail'
import { playersQueryOptions } from '#/features/players/playersQuery'
import { gamesQueryOptions } from '#/features/teamStatistics/gamesQuery'

export const Route = createFileRoute('/_authenticated/matches/$matchId')({
  component: MatchRoute,
  pendingComponent: () => <Loader />,
  errorComponent: ({ error }) => (
    <Alert color="red" title="Wedstrijd kon niet worden geladen">
      {String(error)}
    </Alert>
  ),
})

function MatchRoute() {
  const { matchId } = Route.useParams()
  const [
    { data: games },
    { data: appearances },
    { data: events },
    { data: players },
  ] = useSuspenseQueries({
    queries: [
      gamesQueryOptions,
      appearancesQueryOptions,
      eventsQueryOptions,
      playersQueryOptions,
    ],
  })
  const game = games.find((candidate) => candidate.id === Number(matchId))

  if (!game) {
    return <Text>Wedstrijd niet gevonden</Text>
  }

  return (
    <MatchDetail
      game={game}
      appearances={appearances.filter(
        (appearance) => appearance.gameId === game.id,
      )}
      events={events.filter((event) => event.gameId === game.id)}
      players={players}
    />
  )
}
