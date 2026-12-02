import { MultiSelect } from '@mantine/core'
import type { OtherEventPlayers, OtherEventType } from './matchReportTypes'
import { otherEventOptions } from './matchReportUtils'
import classes from './matchReportEventsSection.module.css'

type MatchReportEventsSectionProps = {
  opponentScore: number
  otherEventPlayers: OtherEventPlayers
  hasSelectedPlayers: boolean
  selectablePlayers: { value: string; label: string }[]
  onUpdatePlayers: (type: OtherEventType, playerIds: string[]) => void
}

export function MatchReportEventsSection({
  opponentScore,
  otherEventPlayers,
  hasSelectedPlayers,
  selectablePlayers,
  onUpdatePlayers,
}: MatchReportEventsSectionProps) {
  const visibleEvents = otherEventOptions.filter(
    (option) => option.type !== 'own_goal' || opponentScore > 0,
  )

  return (
    <section className={classes.section}>
      <h2 className={classes.title}>Overige gebeurtenissen</h2>
      <div className={classes.events}>
        {visibleEvents.map((option) => (
          <MultiSelect
            className={classes.eventSelect}
            key={option.type}
            label={option.label}
            placeholder="Selecteer spelers"
            data={selectablePlayers}
            value={otherEventPlayers[option.type]}
            onChange={(playerIds) => onUpdatePlayers(option.type, playerIds)}
            searchable
            clearable
            disabled={!hasSelectedPlayers}
            maxDropdownHeight={240}
          />
        ))}
      </div>
    </section>
  )
}
