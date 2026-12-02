import { Alert, Loader } from '@mantine/core'
import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { MatchesOverview } from '#/features/matches/matchesOverview'
import { gamesQueryOptions } from '#/features/teamStatistics/gamesQuery'

export const Route = createFileRoute('/_authenticated/matches/')({
  component: MatchesRoute,
  pendingComponent: () => <Loader />,
  errorComponent: ({ error }) => (
    <Alert color="red" title="Wedstrijden konden niet worden geladen">
      {String(error)}
    </Alert>
  ),
})

function MatchesRoute() {
  const { data: games } = useSuspenseQuery(gamesQueryOptions)

  return <MatchesOverview games={games} />
}
