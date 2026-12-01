import { Badge, Text } from '@mantine/core'
import type { GameResult } from '#/features/teamStatistics/teamStatistics'

type ResultBadgeProps = {
  result: GameResult | null
}

export function ResultBadge({ result }: ResultBadgeProps) {
  if (!result) {
    return (
      <Text c="dimmed" span aria-label="Nog niet gespeeld">
        –
      </Text>
    )
  }

  return (
    <Badge
      color={result.color}
      circle
      size="lg"
      title={result.label}
      aria-label={result.label}
    >
      {result.abbreviation}
    </Badge>
  )
}
