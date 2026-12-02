import type { GameEvent } from '#/features/events/eventsQuery'
import type { Game } from '#/features/teamStatistics/gamesQuery'
import type { MatchReportRequest } from '#/features/matches/matchReportRequest'
import type {
  GoalDraft,
  OtherEventPlayers,
  OtherEventType,
} from './matchReportTypes'
import { emptyOtherEventPlayers, otherEventOptions } from './matchReportUtils'

export function getSavedOtherEventPlayers(
  gameEvents: GameEvent[],
  opponentScore: number,
): OtherEventPlayers {
  const savedPlayers = emptyOtherEventPlayers()
  for (const event of gameEvents) {
    const option = otherEventOptions.find(
      (candidate) => candidate.type === event.type,
    )
    if (
      option !== undefined &&
      (option.type !== 'own_goal' || opponentScore > 0)
    ) {
      addSavedOtherEventPlayer(savedPlayers, option.type, event.playerId)
    }
  }
  return savedPlayers
}

export function removePlayerFromOtherEventPlayers(
  current: OtherEventPlayers,
  playerId: number,
): OtherEventPlayers {
  const selectedId = String(playerId)
  return {
    own_goal: current.own_goal.filter((id) => id !== selectedId),
    yellow_card: current.yellow_card.filter((id) => id !== selectedId),
    red_card: current.red_card.filter((id) => id !== selectedId),
    throwin_failed: current.throwin_failed.filter((id) => id !== selectedId),
    injury: current.injury.filter((id) => id !== selectedId),
  }
}

export function updateGoalDraft(
  goal: GoalDraft,
  targetId: string,
  field: 'scorerId' | 'assisterId',
  value: string | null,
): GoalDraft {
  const isTarget = goal.id === targetId
  const updatedGoal = isTarget
    ? field === 'scorerId'
      ? { ...goal, scorerId: value }
      : { ...goal, assisterId: value }
    : goal
  const shouldClearAssister =
    isTarget &&
    field === 'scorerId' &&
    updatedGoal.scorerId === updatedGoal.assisterId

  return shouldClearAssister
    ? { ...updatedGoal, assisterId: null }
    : updatedGoal
}

export function updateOtherEventTypePlayers(
  current: OtherEventPlayers,
  type: OtherEventType,
  playerIds: string[],
): OtherEventPlayers {
  let updated = current
  switch (type) {
    case 'own_goal':
      updated = { ...current, own_goal: playerIds }
      break
    case 'yellow_card':
      updated = { ...current, yellow_card: playerIds }
      break
    case 'red_card':
      updated = { ...current, red_card: playerIds }
      break
    case 'throwin_failed':
      updated = { ...current, throwin_failed: playerIds }
      break
    case 'injury':
      updated = { ...current, injury: playerIds }
      break
  }
  return updated
}

export function hasValidGoalDrafts(
  goalDrafts: GoalDraft[],
  odinScore: number,
  selectedPlayerIds: number[],
): boolean {
  return (
    odinScore === 0 ||
    (goalDrafts.length === odinScore &&
      goalDrafts.every((goal) => isValidGoalDraft(goal, selectedPlayerIds)))
  )
}

export function createGoalEvents(
  goalDrafts: GoalDraft[],
): MatchReportRequest['events'] {
  const events: MatchReportRequest['events'] = []
  for (const goal of goalDrafts) {
    if (goal.scorerId !== null) {
      events.push({
        player_id: Number(goal.scorerId),
        event_type: 'goal',
        minute: goal.minute,
      })
    }
    if (goal.assisterId !== null) {
      events.push({
        player_id: Number(goal.assisterId),
        event_type: 'assist',
        minute: goal.assistMinute,
      })
    }
  }
  return events
}

export function appendOtherEvents(
  events: MatchReportRequest['events'],
  type: OtherEventType,
  otherEventPlayers: OtherEventPlayers,
  allEvents: GameEvent[],
  editingGame: Game | null,
): void {
  for (const playerId of getOtherEventPlayerIds(otherEventPlayers, type)) {
    const savedEvent =
      editingGame === null
        ? undefined
        : allEvents.find(
            (event) =>
              event.gameId === editingGame.id &&
              event.type === type &&
              event.playerId === Number(playerId),
          )
    events.push({
      player_id: Number(playerId),
      event_type: type,
      minute: savedEvent?.minute ?? null,
    })
  }
}

function isValidGoalDraft(
  goal: GoalDraft,
  selectedPlayerIds: number[],
): boolean {
  const scorerId = goal.scorerId === null ? null : Number(goal.scorerId)
  const assisterId = goal.assisterId === null ? null : Number(goal.assisterId)
  const scorerIsValid =
    scorerId === null || selectedPlayerIds.includes(scorerId)
  const assisterIsValid =
    assisterId === null || selectedPlayerIds.includes(assisterId)
  const scorerAndAssisterDiffer =
    scorerId === null || assisterId === null || scorerId !== assisterId
  return scorerIsValid && assisterIsValid && scorerAndAssisterDiffer
}

function addSavedOtherEventPlayer(
  current: OtherEventPlayers,
  type: OtherEventType,
  playerId: number,
): void {
  const selectedId = String(playerId)
  switch (type) {
    case 'own_goal':
      current.own_goal.push(selectedId)
      break
    case 'yellow_card':
      current.yellow_card.push(selectedId)
      break
    case 'red_card':
      current.red_card.push(selectedId)
      break
    case 'throwin_failed':
      current.throwin_failed.push(selectedId)
      break
    case 'injury':
      current.injury.push(selectedId)
      break
  }
}

function getOtherEventPlayerIds(
  playersByEvent: OtherEventPlayers,
  type: OtherEventType,
): string[] {
  let playerIds: string[] = []
  switch (type) {
    case 'own_goal':
      playerIds = playersByEvent.own_goal
      break
    case 'yellow_card':
      playerIds = playersByEvent.yellow_card
      break
    case 'red_card':
      playerIds = playersByEvent.red_card
      break
    case 'throwin_failed':
      playerIds = playersByEvent.throwin_failed
      break
    case 'injury':
      playerIds = playersByEvent.injury
      break
  }
  return playerIds
}
