import { Stack, Text } from '@mantine/core'
import type { Appearance } from '#/features/appearances/appearancesQuery'
import { PlayerLink } from '#/features/players/components/playerLink/playerLink'
import type { Player } from '#/features/players/playersQuery'

type LineupGroupProps = {
  title: string
  appearances: Appearance[]
  playersById: Map<number, Player>
}

export function LineupGroup({
  title,
  appearances,
  playersById,
}: LineupGroupProps) {
  const sortedAppearances = [...appearances].sort(
    (left, right) =>
      (playersById.get(left.playerId)?.shirtNumber ?? Infinity) -
      (playersById.get(right.playerId)?.shirtNumber ?? Infinity),
  )

  return appearances.length === 0 ? null : (
    <Stack gap="xs">
      <Text fw={600} size="sm" c="dimmed">
        {title}
      </Text>
      {sortedAppearances.map((appearance) => {
        const player = playersById.get(appearance.playerId)

        return (
          <PlayerLink
            key={appearance.playerId}
            playerId={appearance.playerId}
            name={
              player
                ? `${player.firstName} ${player.lastName}`
                : `Speler ${appearance.playerId}`
            }
            shirtNumber={player?.shirtNumber ?? null}
          >
            {appearance.minutesPlayed !== null && (
              <Text c="dimmed" size="sm">
                {appearance.minutesPlayed}'
              </Text>
            )}
          </PlayerLink>
        )
      })}
    </Stack>
  )
}
