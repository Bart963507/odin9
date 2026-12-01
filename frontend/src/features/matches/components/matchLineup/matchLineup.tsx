import { Card, Stack, Text, Title } from '@mantine/core'
import type { Appearance } from '#/features/appearances/appearancesQuery'
import { LineupGroup } from '#/features/matches/components/lineupGroup/lineupGroup'
import type { Player } from '#/features/players/playersQuery'

type MatchLineupProps = {
  appearances: Appearance[]
  playersById: Map<number, Player>
}

export function MatchLineup({ appearances, playersById }: MatchLineupProps) {
  const starters = appearances.filter((appearance) => appearance.started)
  const others = appearances.filter((appearance) => !appearance.started)

  return (
    <Card p="md">
      <Stack gap="md">
        <Title order={2} size="h3">
          Opstelling
        </Title>
        {appearances.length === 0 ? (
          <Text c="dimmed">Geen opstelling bekend.</Text>
        ) : (
          <>
            <LineupGroup
              title="Basis"
              appearances={starters}
              playersById={playersById}
            />
            <LineupGroup
              title={starters.length > 0 ? 'Wissels' : 'Spelers'}
              appearances={others}
              playersById={playersById}
            />
          </>
        )}
      </Stack>
    </Card>
  )
}
