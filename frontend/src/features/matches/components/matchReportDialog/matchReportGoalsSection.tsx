import { Alert, Select } from '@mantine/core'
import type { GoalDraft, PlayerOption } from './matchReportTypes'
import classes from './matchReportGoalsSection.module.css'

type MatchReportGoalsSectionProps = {
  goalDrafts: GoalDraft[]
  selectablePlayers: PlayerOption[]
  onUpdateGoal: (
    goalId: string,
    field: 'scorerId' | 'assisterId',
    value: string | null,
  ) => void
}

export function MatchReportGoalsSection({
  goalDrafts,
  selectablePlayers,
  onUpdateGoal,
}: MatchReportGoalsSectionProps) {
  const hasUnassignedScorer = goalDrafts.some((goal) => goal.scorerId === null)

  return (
    <section className={classes.section}>
      <h2 className={classes.title}>Doelpunten en assists van Odin</h2>
      <div className={classes.goalList}>
        {goalDrafts.map((goal, index) => (
          <div className={classes.goalRow} key={goal.id}>
            <Select
              label={`Doelpunt ${index + 1}`}
              placeholder="Kies de doelpuntenmaker"
              data={selectablePlayers}
              value={goal.scorerId}
              onChange={(value) => onUpdateGoal(goal.id, 'scorerId', value)}
              searchable
            />
            <Select
              label="Assist (optioneel)"
              placeholder="Geen assist"
              data={selectablePlayers.filter(
                (player) => player.value !== goal.scorerId,
              )}
              value={goal.assisterId}
              onChange={(value) => onUpdateGoal(goal.id, 'assisterId', value)}
              searchable
              clearable
            />
          </div>
        ))}
      </div>
      {hasUnassignedScorer && (
        <Alert className={classes.warning}>
          Niet alle Odin-doelpunten hebben een maker. Je kunt alsnog opslaan
          en/of assists toekennen.
        </Alert>
      )}
    </section>
  )
}
