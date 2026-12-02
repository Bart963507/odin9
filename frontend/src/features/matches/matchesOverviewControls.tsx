import { Button, Select } from '@mantine/core'
import classes from './matchesOverviewControls.module.css'

type MatchesOverviewControlsProps = {
  competitions: string[]
  competition: string | null
  onCompetitionChange: (competition: string | null) => void
  onAddMatch: () => void
}

export function MatchesOverviewControls({
  competitions,
  competition,
  onCompetitionChange,
  onAddMatch,
}: MatchesOverviewControlsProps) {
  return (
    <div className={classes.controls}>
      <Select
        className={classes.competition}
        label="Competitie"
        placeholder="Alle competities"
        data={competitions}
        value={competition}
        onChange={onCompetitionChange}
        clearable
      />
      <Button className={classes.addMatch} onClick={onAddMatch}>
        <span className={classes.plus} aria-hidden="true">
          +
        </span>
        Wedstrijd toevoegen
      </Button>
    </div>
  )
}
