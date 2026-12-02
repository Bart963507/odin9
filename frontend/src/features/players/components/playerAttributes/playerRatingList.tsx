import { Text } from '@mantine/core'
import type { Player, PlayerAttributes } from '#/features/players/playersQuery'
import classes from './playerRatingList.module.css'

type RatingKey = keyof Pick<
  PlayerAttributes,
  | 'hairiness'
  | 'aggression'
  | 'selfControl'
  | 'speed'
  | 'thirdHalfWork'
  | 'tackling'
  | 'trainingReadiness'
  | 'moppieScore'
>

type RatingOption = {
  key: RatingKey
  label: string
  getValue: (player: Player) => number | null
  getMaximumValue?: (player: Player) => number
  minimumValue?: number
  usesHairinessColors?: boolean
}

const editableRatingOptions: readonly RatingOption[] = [
  {
    key: 'hairiness',
    label: 'Harigheid',
    getValue: (player: Player) => player.hairiness,
    usesHairinessColors: true,
  },
  {
    key: 'aggression',
    label: 'Agressie',
    getValue: (player: Player) => player.aggression,
  },
  {
    key: 'selfControl',
    label: 'Zelfbeheersing',
    getValue: (player: Player) => player.selfControl,
  },
  {
    key: 'speed',
    label: 'Snelheid',
    getValue: (player: Player) => player.speed,
  },
  {
    key: 'thirdHalfWork',
    label: 'Derdehelft-inzet',
    getValue: (player: Player) => player.thirdHalfWork,
  },
  {
    key: 'tackling',
    label: 'Tackelen',
    getValue: (player: Player) => player.tackling,
  },
  {
    key: 'trainingReadiness',
    label: 'Trainingsbereidheid',
    getValue: (player: Player) => player.trainingReadiness,
  },
]

const ratingOptions: readonly RatingOption[] = [
  ...editableRatingOptions,
  {
    key: 'moppieScore',
    label: 'Moppie-score (seizoen)',
    getValue: (player: Player) => player.moppieScore,
    getMaximumValue: (player: Player) => player.moppieScoreMax,
    minimumValue: 0,
  },
]

type PlayerRatingListProps = {
  player: Player
}

export function PlayerRatingList({ player }: PlayerRatingListProps) {
  return (
    <div className={classes.ratingList}>
      {ratingOptions.map((option) => {
        const minimumValue = option.minimumValue ?? 1
        const maximumValue = option.getMaximumValue?.(player) ?? 99

        return (
          <PlayerRating
            key={option.key}
            label={option.label}
            value={normalizeRating(
              option.getValue(player),
              minimumValue,
              maximumValue,
            )}
            minimumValue={minimumValue}
            maximumValue={maximumValue}
            usesHairinessColors={option.usesHairinessColors ?? false}
          />
        )
      })}
    </div>
  )
}

type PlayerRatingProps = {
  label: string
  value: number | null
  minimumValue: number
  maximumValue: number
  usesHairinessColors: boolean
}

function PlayerRating({
  label,
  value,
  minimumValue,
  maximumValue,
  usesHairinessColors,
}: PlayerRatingProps) {
  const hasScale = maximumValue > minimumValue
  const accessibleValue =
    value === null ? 'niet ingevuld' : `${value} van ${maximumValue}`

  return (
    <div className={classes.ratingRow}>
      <Text size="sm" fw={600} className={classes.ratingLabel}>
        {label}
      </Text>
      <div
        className={`${classes.gauge} ${
          value === null || !hasScale ? classes.gaugeUnset : ''
        }`}
        role="img"
        aria-label={`${label}: ${accessibleValue}`}
      >
        <div
          className={`${classes.gaugeArc} ${
            usesHairinessColors ? classes.hairinessArc : ''
          }`}
        />
        {value !== null && hasScale && (
          <div
            className={classes.needle}
            style={{
              transform: `rotate(${needleRotation(value, minimumValue, maximumValue)}deg)`,
            }}
          />
        )}
        <div className={classes.gaugeHub} />
      </div>
    </div>
  )
}

function normalizeRating(
  value: number | null,
  minimumValue: number,
  maximumValue: number,
): number | null {
  return value === null
    ? null
    : Math.min(maximumValue, Math.max(minimumValue, value))
}

function needleRotation(
  value: number,
  minimumValue: number,
  maximumValue: number,
): number {
  return -90 + ((value - minimumValue) / (maximumValue - minimumValue)) * 180
}
