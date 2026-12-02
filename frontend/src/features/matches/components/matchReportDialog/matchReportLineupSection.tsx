import { Checkbox } from '@mantine/core'
import type { Player } from '#/features/players/playersQuery'
import { getPlayerName, groupPlayers } from './matchReportUtils'
import classes from './matchReportLineupSection.module.css'

type MatchReportLineupSectionProps = {
  players: Player[]
  selectedPlayerIds: number[]
  onTogglePlayer: (playerId: number) => void
}

export function MatchReportLineupSection({
  players,
  selectedPlayerIds,
  onTogglePlayer,
}: MatchReportLineupSectionProps) {
  const playerGroups = groupPlayers(players)

  return (
    <section className={classes.section}>
      <h2 className={classes.title}>Wie speelden er?</h2>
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
                    <Checkbox.Card
                      className={classes.playerCard}
                      key={player.id}
                      checked={selectedPlayerIds.includes(player.id)}
                      onClick={() => onTogglePlayer(player.id)}
                    >
                      <Checkbox.Indicator />
                      <span className={classes.playerName}>
                        {getPlayerName(player)}
                      </span>
                    </Checkbox.Card>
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
