import { Card, Group, Stack, Text, Title } from '@mantine/core'
import type { GameEvent } from '#/features/events/eventsQuery'
import { eventTypeLabels } from '#/features/matches/matches'
import type { Player } from '#/features/players/playersQuery'
import classes from './matchEvents.module.css'

type MatchEventsProps = {
  events: GameEvent[]
  playersById: Map<number, Player>
}

export function MatchEvents({ events, playersById }: MatchEventsProps) {
  const sortedEvents = [...events].sort(
    (left, right) => (left.minute ?? Infinity) - (right.minute ?? Infinity),
  )

  return (
    <Card p="md">
      <Stack gap="md">
        <Title order={2} size="h3">
          Gebeurtenissen
        </Title>
        {sortedEvents.length === 0 ? (
          <Text c="dimmed">Geen gebeurtenissen.</Text>
        ) : (
          <Stack gap="xs">
            {sortedEvents.map((event, index) => {
              const player = playersById.get(event.playerId)

              return (
                <Group key={index} gap="sm" wrap="nowrap">
                  <Text className={classes.minute}>
                    {event.minute !== null ? `${event.minute}'` : ''}
                  </Text>
                  <Text fw={600} className={classes.type}>
                    {eventTypeLabels[event.type]}
                  </Text>
                  <Text>
                    {player
                      ? `${player.firstName} ${player.lastName}`
                      : `Speler ${event.playerId}`}
                  </Text>
                </Group>
              )
            })}
          </Stack>
        )}
      </Stack>
    </Card>
  )
}
