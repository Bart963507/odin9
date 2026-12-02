import { Anchor, Group, Stack, Text } from '@mantine/core'
import { Link } from '@tanstack/react-router'
import type { Appearance } from '#/features/appearances/appearancesQuery'
import type { Player } from '#/features/players/playersQuery'
import classes from './lineupGroup.module.css'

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
  if (appearances.length === 0) return null

  const sortedAppearances = [...appearances].sort(
    (left, right) =>
      (playersById.get(left.playerId)?.shirtNumber ?? Infinity) -
      (playersById.get(right.playerId)?.shirtNumber ?? Infinity),
  )

  return (
    <Stack gap="xs">
      <Text fw={600} size="sm" c="dimmed">
        {title}
      </Text>
      {sortedAppearances.map((appearance) => {
        const player = playersById.get(appearance.playerId)

        return (
          <Group key={appearance.playerId} gap="sm" wrap="nowrap">
            <Text className={classes.shirtNumber}>
              {player?.shirtNumber ?? ''}
            </Text>
            <Anchor
              className={classes.name}
              renderRoot={(props) => (
                <Link
                  {...props}
                  to="/players/$playerId"
                  params={{ playerId: String(appearance.playerId) }}
                />
              )}
            >
              {player
                ? `${player.firstName} ${player.lastName}`
                : `Speler ${appearance.playerId}`}
            </Anchor>
            {appearance.minutesPlayed !== null && (
              <Text c="dimmed" size="sm">
                {appearance.minutesPlayed}'
              </Text>
            )}
          </Group>
        )
      })}
    </Stack>
  )
}
