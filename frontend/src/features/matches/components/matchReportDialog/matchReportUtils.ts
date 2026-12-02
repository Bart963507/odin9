import type { GameEvent } from '#/features/events/eventsQuery'
import { PlayerRole } from '#/features/players/playersQuery'
import type { Player } from '#/features/players/playersQuery'
import type {
  GoalDraft,
  OtherEventPlayers,
  OtherEventType,
  PlayerRoleGroup,
} from './matchReportTypes'

type OtherEventOption = {
  type: OtherEventType
  label: string
}

export const otherEventOptions = [
  { type: 'own_goal', label: 'Eigen doelpunt' },
  { type: 'yellow_card', label: 'Gele kaart' },
  { type: 'red_card', label: 'Rode kaart' },
  { type: 'throwin_failed', label: 'Mislukte inworp' },
  { type: 'injury', label: 'Blessure' },
] as const satisfies readonly OtherEventOption[]

const roleOrder: PlayerRole[] = [
  PlayerRole.Goalkeeper,
  PlayerRole.Defender,
  PlayerRole.Midfielder,
  PlayerRole.Forward,
]
const automaticCleanSheetPlayerId = 3

export function parseScore(value: number | string): number | null {
  const score = Number(value)
  return value !== '' && Number.isSafeInteger(score) && score >= 0
    ? score
    : null
}

export function emptyGoalDraft(): GoalDraft {
  return {
    id: crypto.randomUUID(),
    scorerId: null,
    assisterId: null,
    minute: null,
    assistMinute: null,
  }
}

export function emptyOtherEventPlayers(): OtherEventPlayers {
  return {
    own_goal: [],
    yellow_card: [],
    red_card: [],
    throwin_failed: [],
    injury: [],
  }
}

export function getGoalDrafts(
  events: GameEvent[],
  goalCount: number,
): GoalDraft[] {
  const savedGoals: GoalDraft[] = []
  const usedAssistIndexes = new Set<number>()

  for (let index = 0; index < events.length; index += 1) {
    const goal = events[index]
    if (goal.type !== 'goal') continue

    let assist: GameEvent | undefined
    for (let nextIndex = index + 1; nextIndex < events.length; nextIndex += 1) {
      const nextEvent = events[nextIndex]
      if (nextEvent.type === 'goal') break
      if (nextEvent.type === 'assist') {
        assist = nextEvent
        usedAssistIndexes.add(nextIndex)
        break
      }
    }

    savedGoals.push({
      id: crypto.randomUUID(),
      scorerId: String(goal.playerId),
      assisterId: assist ? String(assist.playerId) : null,
      minute: goal.minute,
      assistMinute: assist?.minute ?? null,
    })
  }

  const goalDrafts = Array.from(
    { length: goalCount },
    (_, index) => savedGoals[index] ?? emptyGoalDraft(),
  )
  const unassignedAssists = events.filter(
    (event, index) => event.type === 'assist' && !usedAssistIndexes.has(index),
  )

  for (const assist of unassignedAssists) {
    const goalWithoutScorer = goalDrafts.find(
      (goal) => goal.scorerId === null && goal.assisterId === null,
    )
    if (goalWithoutScorer === undefined) break
    goalWithoutScorer.assisterId = String(assist.playerId)
  }

  return goalDrafts
}

export function getPlayerName(player: Player): string {
  const number = player.shirtNumber === null ? '' : ` #${player.shirtNumber}`
  return `${player.firstName} ${player.lastName}${number}`
}

export function getAutomaticCleanSheetPlayer(
  players: Player[],
  selectedPlayerIds: number[],
): Player | undefined {
  return players.find(
    (player) =>
      player.id === automaticCleanSheetPlayerId &&
      selectedPlayerIds.includes(player.id),
  )
}

export function groupPlayers(players: Player[]): PlayerRoleGroup[] {
  const groups: PlayerRoleGroup[] = []

  for (const role of roleOrder) {
    const playersForRole = players.filter((player) => player.role === role)
    const playersByPosition = new Map<string, Player[]>()

    for (const player of playersForRole) {
      const positionPlayers = playersByPosition.get(player.position) ?? []
      positionPlayers.push(player)
      playersByPosition.set(player.position, positionPlayers)
    }

    const positions = [...playersByPosition.entries()]
      .sort(([left], [right]) => left.localeCompare(right, 'nl'))
      .map(([position, positionPlayers]) => ({
        position,
        players: positionPlayers.sort((left, right) =>
          getPlayerName(left).localeCompare(getPlayerName(right), 'nl'),
        ),
      }))

    if (positions.length > 0) groups.push({ role, positions })
  }

  return groups
}
