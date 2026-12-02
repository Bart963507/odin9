import { Select, Stack, Text, Title } from '@mantine/core'
import { useState } from 'react'
import { MatchesTable } from '#/features/matches/components/matchesTable/matchesTable'
import {
  getCompetitions,
  isPlayed,
  sortNewestFirst,
} from '#/features/matches/matches'
import type { Game } from '#/features/teamStatistics/gamesQuery'

type MatchesOverviewProps = {
  games: Game[]
}

export function MatchesOverview({ games }: MatchesOverviewProps) {
  const [competition, setCompetition] = useState<string | null>(null)
  const playedGames = games.filter(isPlayed)
  const visibleGames = sortNewestFirst(playedGames).filter(
    (game) => competition === null || game.competition === competition,
  )

  return (
    <Stack gap="md">
      <Title order={1}>Wedstrijden</Title>
      <Select
        label="Competitie"
        placeholder="Alle competities"
        data={getCompetitions(playedGames)}
        value={competition}
        onChange={setCompetition}
        clearable
        w={{ base: '100%', sm: 260 }}
      />
      {visibleGames.length > 0 ? (
        <MatchesTable games={visibleGames} />
      ) : (
        <Text c="dimmed" role="status">
          Geen wedstrijden gevonden.
        </Text>
      )}
    </Stack>
  )
}
