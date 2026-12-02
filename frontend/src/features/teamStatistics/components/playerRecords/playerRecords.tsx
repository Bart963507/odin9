import { Card, SimpleGrid, Stack, Text, Title } from '@mantine/core'
import type { PlayerStatsWithName } from '#/features/statsTable/statsQuery'
import {
  formatMarketValue,
  marketValue,
} from '#/features/players/components/marketValueSection/marketValue'
import { PlayerLink } from '#/features/players/components/playerLink/playerLink'
import { getPlayerLeaders, playerLeaderStats } from '../../teamStatistics'
import classes from './playerRecords.module.css'

type PlayerRecordsProps = {
  players: PlayerStatsWithName[]
}

type PlayerStatRecordProps = {
  players: PlayerStatsWithName[]
  stat: (typeof playerLeaderStats)[number]
}

type MarketValueRecordProps = {
  highestMarketValue: number
  leaders: PlayerStatsWithName[]
}

type PlayerLeaderLinksProps = {
  leaders: PlayerStatsWithName[]
}

function PlayerLeaderLinks({ leaders }: PlayerLeaderLinksProps) {
  return (
    <Stack gap="xs" className={classes.leaderNames}>
      {leaders.map((player) => (
        <PlayerLink
          key={player.playerId}
          playerId={player.playerId}
          name={`${player.firstName} ${player.lastName}`}
          shirtNumber={player.shirtNumber}
        />
      ))}
    </Stack>
  )
}

function PlayerStatRecord({ players, stat }: PlayerStatRecordProps) {
  const leaders = getPlayerLeaders(players, stat.key)
  const leaderValue = leaders.length > 0 ? leaders[0][stat.key] : 0

  return (
    <Card p="md" className={classes.leaderCard}>
      <Text size="sm">
        Meeste {stat.label.toLowerCase()}: {leaderValue}{' '}
      </Text>
      {leaderValue > 0 ? (
        <PlayerLeaderLinks leaders={leaders} />
      ) : (
        <Text c="dimmed">Nog geen registraties</Text>
      )}
    </Card>
  )
}

function MarketValueRecord({
  highestMarketValue,
  leaders,
}: MarketValueRecordProps) {
  return (
    <Card p="md" className={classes.leaderCard}>
      <Text size="sm" c="dimmed">
        Hoogste marktwaarde: {formatMarketValue(highestMarketValue)}
      </Text>
      {leaders.length > 0 ? (
        <PlayerLeaderLinks leaders={leaders} />
      ) : (
        <Text c="dimmed">Nog geen registraties</Text>
      )}
    </Card>
  )
}

export function PlayerRecords({ players }: PlayerRecordsProps) {
  const playerMarketValues = players.map((player) => ({
    player,
    value: marketValue(player).total,
  }))
  const highestMarketValue = playerMarketValues.reduce(
    (highest, entry) => Math.max(highest, entry.value),
    0,
  )
  const marketValueLeaders = playerMarketValues.filter(
    (entry) => entry.value === highestMarketValue,
  )

  return (
    <Stack gap="sm">
      <Title order={2} size="h3">
        Spelerrecords
      </Title>
      <SimpleGrid cols={{ base: 1, xs: 2, md: 3 }}>
        {playerLeaderStats.map((stat) => (
          <PlayerStatRecord key={stat.key} players={players} stat={stat} />
        ))}
        <MarketValueRecord
          highestMarketValue={highestMarketValue}
          leaders={marketValueLeaders.map(({ player }) => player)}
        />
      </SimpleGrid>
    </Stack>
  )
}
