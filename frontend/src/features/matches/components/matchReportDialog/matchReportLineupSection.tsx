import { Checkbox, Text } from '@mantine/core'
import type { Player } from '#/features/players/playersQuery'
import { getPlayerName, groupPlayers } from './matchReportUtils'
import classes from './matchReportLineupSection.module.css'

type MatchReportLineupSectionProps = {
  players: Player[]
  selectedPlayerIds: number[]
  onTogglePlayer: (playerId: number) => void
  moppieAttendancePlayerIds: number[]
  onToggleMoppieAttendance: (playerId: number) => void
}

export function MatchReportLineupSection({
  players,
  selectedPlayerIds,
  onTogglePlayer,
  moppieAttendancePlayerIds,
  onToggleMoppieAttendance,
}: MatchReportLineupSectionProps) {
  const playerGroups = groupPlayers(players)

  return (
    <section className={classes.section}>
      <h2 className={classes.title}>Wie speelden er?</h2>
      <Text size="xs" c="dimmed">
        Vink ook aan bij wie de vriendin als supporter aanwezig was; dit kan ook
        als de speler niet heeft meegespeeld.
      </Text>
      <div className={classes.groups}>
        {playerGroups.map((roleGroup) => (
          <section className={classes.roleGroup} key={roleGroup.role}>
            <h3 className={classes.roleTitle}>{roleGroup.role}</h3>
            {roleGroup.positions.map((positionGroup) => (
              <div
                className={classes.positionGroup}
                key={positionGroup.position}
              >
                <h4 className={classes.positionTitle}>
                  {positionGroup.position}
                </h4>
                <div className={classes.playerGrid}>
                  {positionGroup.players.map((player) => (
                    <div className={classes.playerOption} key={player.id}>
                      <Checkbox.Card
                        className={classes.playerCard}
                        checked={selectedPlayerIds.includes(player.id)}
                        onClick={() => onTogglePlayer(player.id)}
                      >
                        <Checkbox.Indicator />
                        <span className={classes.playerName}>
                          {getPlayerName(player)}
                        </span>
                      </Checkbox.Card>
                      <Checkbox
                        className={classes.moppieCheckbox}
                        size="xs"
                        label="Vriendin aanwezig"
                        checked={moppieAttendancePlayerIds.includes(player.id)}
                        onChange={() => onToggleMoppieAttendance(player.id)}
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </section>
        ))}
      </div>
    </section>
  )
}
