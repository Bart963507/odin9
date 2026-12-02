import { Alert, NumberInput } from '@mantine/core'
import classes from './matchReportScoreSection.module.css'

type MatchReportScoreSectionProps = {
  home: string
  away: string
  homeScore: number | string
  awayScore: number | string
  onScoreChange: (side: 'home' | 'away', value: number | string) => void
  maxGoalLimitExceeded: boolean
  maxTrackableGoals: number
}

export function MatchReportScoreSection({
  home,
  away,
  homeScore,
  awayScore,
  onScoreChange,
  maxGoalLimitExceeded,
  maxTrackableGoals,
}: MatchReportScoreSectionProps) {
  return (
    <section className={classes.section}>
      <h2 className={classes.title}>Uitslag</h2>
      <div className={classes.scoreGrid}>
        <NumberInput
          label={home}
          value={homeScore}
          onChange={(value) => onScoreChange('home', value)}
          min={0}
          allowDecimal={false}
          allowNegative={false}
          required
        />
        <NumberInput
          label={away}
          value={awayScore}
          onChange={(value) => onScoreChange('away', value)}
          min={0}
          allowDecimal={false}
          allowNegative={false}
          required
        />
      </div>
      {maxGoalLimitExceeded && (
        <Alert className={classes.limitWarning} role="alert">
          Per wedstrijd kunnen maximaal {maxTrackableGoals} Odin-doelpunten
          worden vastgelegd.
        </Alert>
      )}
    </section>
  )
}
