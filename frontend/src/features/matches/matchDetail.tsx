import { Anchor, Card, SimpleGrid, Stack, Text, Title } from '@mantine/core'
import { Link } from '@tanstack/react-router'
import type { Appearance } from '#/features/appearances/appearancesQuery'
import type { GameEvent } from '#/features/events/eventsQuery'
import { MatchEvents } from '#/features/matches/components/matchEvents/matchEvents'
import { MatchLineup } from '#/features/matches/components/matchLineup/matchLineup'
import { ResultBadge } from '#/features/matches/components/resultBadge/resultBadge'
import {
  formatMatchDate,
  formatScore,
  getMatchResult,
} from '#/features/matches/matches'
import type { Player } from '#/features/players/playersQuery'
import type { Game } from '#/features/teamStatistics/gamesQuery'
import classes from './matchDetail.module.css'

type MatchDetailProps = {
  game: Game
  appearances: Appearance[]
  events: GameEvent[]
  players: Player[]
}

export function MatchDetail({
  game,
  appearances,
  events,
  players,
}: MatchDetailProps) {
  const playersById = new Map(players.map((player) => [player.id, player]))

  return (
    <Stack gap="lg">
      <Anchor
        size="sm"
        renderRoot={(props) => <Link {...props} to="/matches" />}
      >
        ← Alle wedstrijden
      </Anchor>

      <Card p="lg">
        <Stack gap="xs" align="center">
          <Text c="dimmed" size="sm">
            {formatMatchDate(game.date)}
            {game.competition ? ` · ${game.competition}` : ''}
          </Text>
          <div className={classes.scoreline}>
            <Title order={1} size="h2" className={classes.homeTeam}>
              {game.home}
            </Title>
            <Text className={classes.score}>{formatScore(game)}</Text>
            <Title order={1} size="h2" className={classes.awayTeam}>
              {game.away}
            </Title>
          </div>
          <ResultBadge result={getMatchResult(game)} />
        </Stack>
      </Card>

      <SimpleGrid cols={{ base: 1, sm: 2 }}>
        <MatchLineup appearances={appearances} playersById={playersById} />
        <MatchEvents events={events} playersById={playersById} />
      </SimpleGrid>
    </Stack>
  )
}
