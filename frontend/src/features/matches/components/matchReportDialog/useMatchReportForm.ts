import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import type { GameEvent } from '#/features/events/eventsQuery'
import type { Game } from '#/features/teamStatistics/gamesQuery'
import { formatMatchDate, isOdinTeamName } from '#/features/matches/matches'
import {
  postMatchReport,
  putMatchReport,
} from '#/features/matches/matchReportRequest'
import type { MatchReportRequest } from '#/features/matches/matchReportRequest'
import type {
  GoalDraft,
  MatchReportDialogProps,
  MatchReportFormState,
  OtherEventPlayers,
  OtherEventType,
} from './matchReportTypes'
import {
  emptyGoalDraft,
  emptyOtherEventPlayers,
  getAutomaticCleanSheetPlayer,
  getGoalDrafts,
  otherEventOptions,
  parseScore,
} from './matchReportUtils'

const maxTrackableGoals = 100

export function useMatchReportForm({
  opened,
  onClose,
  games,
  players,
  editingGame = null,
  appearances,
  events,
}: MatchReportDialogProps): MatchReportFormState {
  const queryClient = useQueryClient()
  const [gameId, setGameId] = useState<string | null>(null)
  const [homeScore, setHomeScore] = useState<number | string>('')
  const [awayScore, setAwayScore] = useState<number | string>('')
  const [selectedPlayerIds, setSelectedPlayerIds] = useState<number[]>([])
  const [moppieAttendancePlayerIds, setMoppieAttendancePlayerIds] = useState<
    number[]
  >([])
  const [goalDrafts, setGoalDrafts] = useState<GoalDraft[]>([])
  const [otherEventPlayers, setOtherEventPlayers] = useState<OtherEventPlayers>(
    emptyOtherEventPlayers,
  )

  const selectedGame =
    editingGame ?? games.find((game) => String(game.id) === gameId)
  const parsedHomeScore = parseScore(homeScore)
  const parsedAwayScore = parseScore(awayScore)
  const isOdinHome = selectedGame ? isOdinTeamName(selectedGame.home) : null
  const odinScore = getOdinScore(parsedHomeScore, parsedAwayScore, isOdinHome)
  const opponentScore = getOpponentScore(
    parsedHomeScore,
    parsedAwayScore,
    isOdinHome,
  )
  const automaticCleanSheetPlayer = getAutomaticCleanSheetPlayer(
    players,
    selectedPlayerIds,
  )
  const selectablePlayers = players
    .filter((player) => selectedPlayerIds.includes(player.id))
    .map((player) => ({
      value: String(player.id),
      label: `${player.firstName} ${player.lastName}${
        player.shirtNumber === null ? '' : ` #${player.shirtNumber}`
      }`,
    }))
  const gameOptions = games.map((game) => ({
    value: String(game.id),
    label: `${formatMatchDate(game.date)} · ${game.home} – ${game.away}`,
  }))

  useEffect(() => {
    if (!opened || editingGame === null) return

    const gameAppearances = appearances.filter(
      (appearance) => appearance.gameId === editingGame.id,
    )
    const gameEvents = events.filter((event) => event.gameId === editingGame.id)
    const isHomeOdin = isOdinTeamName(editingGame.home)
    const opponentScoreForGame = isHomeOdin
      ? (editingGame.goalsOpponent ?? 0)
      : (editingGame.goalsOdin ?? 0)

    setGameId(String(editingGame.id))
    setHomeScore(
      isHomeOdin
        ? (editingGame.goalsOdin ?? 0)
        : (editingGame.goalsOpponent ?? 0),
    )
    setAwayScore(
      isHomeOdin
        ? (editingGame.goalsOpponent ?? 0)
        : (editingGame.goalsOdin ?? 0),
    )
    setSelectedPlayerIds(
      gameAppearances.map((appearance) => appearance.playerId),
    )
    setMoppieAttendancePlayerIds(editingGame.moppieAttendancePlayerIds)
    setGoalDrafts(getGoalDrafts(gameEvents, editingGame.goalsOdin ?? 0))
    setOtherEventPlayers(
      getSavedOtherEventPlayers(gameEvents, opponentScoreForGame),
    )
  }, [appearances, editingGame, events, opened])

  const saveReport = useMutation({
    mutationFn: ({
      report,
      isEditing,
    }: {
      report: MatchReportRequest
      isEditing: boolean
    }) => (isEditing ? putMatchReport(report) : postMatchReport(report)),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['games'] }),
        queryClient.invalidateQueries({ queryKey: ['appearances'] }),
        queryClient.invalidateQueries({ queryKey: ['events'] }),
        queryClient.invalidateQueries({ queryKey: ['stats'] }),
        queryClient.invalidateQueries({ queryKey: ['players'] }),
      ])
      closeDialog()
    },
  })

  function closeDialog() {
    setGameId(null)
    setHomeScore('')
    setAwayScore('')
    setSelectedPlayerIds([])
    setMoppieAttendancePlayerIds([])
    setGoalDrafts([])
    setOtherEventPlayers(emptyOtherEventPlayers())
    saveReport.reset()
    onClose()
  }

  function selectGame(nextGameId: string | null) {
    setGameId(nextGameId)
    setHomeScore('')
    setAwayScore('')
    setSelectedPlayerIds([])
    setMoppieAttendancePlayerIds([])
    setGoalDrafts([])
    setOtherEventPlayers(emptyOtherEventPlayers())
  }

  function updateScore(side: 'home' | 'away', value: number | string) {
    const nextHomeScore = side === 'home' ? value : homeScore
    const nextAwayScore = side === 'away' ? value : awayScore
    setHomeScore(nextHomeScore)
    setAwayScore(nextAwayScore)

    const nextHomeNumber = parseScore(nextHomeScore)
    const nextAwayNumber = parseScore(nextAwayScore)
    const nextOdinScore = getOdinScore(
      nextHomeNumber,
      nextAwayNumber,
      isOdinHome,
    )
    const nextOpponentScore = getOpponentScore(
      nextHomeNumber,
      nextAwayNumber,
      isOdinHome,
    )
    const newGoalDrafts =
      nextOdinScore === null || nextOdinScore > maxTrackableGoals
        ? []
        : Array.from({ length: nextOdinScore }, () => emptyGoalDraft())

    setGoalDrafts((current) =>
      newGoalDrafts.map((goal, index) => current[index] ?? goal),
    )
    if (nextOpponentScore === 0) {
      setOtherEventPlayers((current) => ({ ...current, own_goal: [] }))
    }
  }

  function togglePlayer(playerId: number) {
    const isSelected = selectedPlayerIds.includes(playerId)
    setSelectedPlayerIds((current) =>
      isSelected
        ? current.filter((id) => id !== playerId)
        : [...current, playerId],
    )

    if (isSelected) {
      setGoalDrafts((current) =>
        current.map((goal) => ({
          ...goal,
          scorerId: goal.scorerId === String(playerId) ? null : goal.scorerId,
          assisterId:
            goal.assisterId === String(playerId) ? null : goal.assisterId,
        })),
      )
      setOtherEventPlayers((current) =>
        removePlayerFromOtherEventPlayers(current, playerId),
      )
    }
  }

  function toggleMoppieAttendance(playerId: number) {
    setMoppieAttendancePlayerIds((current) =>
      current.includes(playerId)
        ? current.filter((id) => id !== playerId)
        : [...current, playerId],
    )
  }

  function updateGoal(
    goalId: string,
    field: 'scorerId' | 'assisterId',
    value: string | null,
  ) {
    setGoalDrafts((current) =>
      current.map((goal) => updateGoalDraft(goal, goalId, field, value)),
    )
  }

  function updateOtherEventPlayers(type: OtherEventType, playerIds: string[]) {
    setOtherEventPlayers((current) =>
      updateOtherEventTypePlayers(current, type, playerIds),
    )
  }

  function submit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault()
    if (!canSave) return

    const matchEvents: MatchReportRequest['events'] =
      createGoalEvents(goalDrafts)
    for (const option of otherEventOptions) {
      appendOtherEvents(
        matchEvents,
        option.type,
        otherEventPlayers,
        events,
        editingGame,
      )
    }

    const existingAppearances = new Map(
      appearances
        .filter((appearance) => appearance.gameId === selectedGame.id)
        .map((appearance) => [appearance.playerId, appearance]),
    )
    const isHomeOdin = isOdinTeamName(selectedGame.home)
    const report: MatchReportRequest = {
      game_id: selectedGame.id,
      date: selectedGame.date,
      home: selectedGame.home,
      away: selectedGame.away,
      competition: selectedGame.competition,
      goals_odin: isHomeOdin ? parsedHomeScore : parsedAwayScore,
      goals_opponent: isHomeOdin ? parsedAwayScore : parsedHomeScore,
      moppie_attendance_player_ids: moppieAttendancePlayerIds,
      lineup: selectedPlayerIds.map((playerId) => {
        const appearance = existingAppearances.get(playerId)
        return {
          player_id: playerId,
          started: appearance?.started ?? null,
          minutes_played: appearance?.minutesPlayed ?? null,
        }
      }),
      events: matchEvents,
    }
    saveReport.mutate({ report, isEditing: editingGame !== null })
  }

  const canSave =
    selectedGame !== undefined &&
    parsedHomeScore !== null &&
    parsedAwayScore !== null &&
    selectedPlayerIds.length > 0 &&
    odinScore !== null &&
    odinScore <= maxTrackableGoals &&
    hasValidGoalDrafts(goalDrafts, odinScore, selectedPlayerIds) &&
    Object.values(otherEventPlayers)
      .flat()
      .every((playerId) => selectedPlayerIds.includes(Number(playerId)))

  return {
    editingGame,
    games,
    gameId,
    gameOptions,
    selectedGame,
    odinScore,
    homeScore,
    awayScore,
    onSelectGame: selectGame,
    onScoreChange: updateScore,
    maxGoalLimitExceeded:
      parsedHomeScore !== null &&
      parsedAwayScore !== null &&
      odinScore !== null &&
      odinScore > maxTrackableGoals,
    maxTrackableGoals,
    players,
    selectedPlayerIds,
    onTogglePlayer: togglePlayer,
    moppieAttendancePlayerIds,
    onToggleMoppieAttendance: toggleMoppieAttendance,
    selectablePlayers,
    goalDrafts,
    onUpdateGoal: updateGoal,
    otherEventPlayers,
    onUpdateOtherEventPlayers: updateOtherEventPlayers,
    opponentScore,
    automaticCleanSheetPlayer,
    onSubmit: submit,
    onCancel: closeDialog,
    isSaving: saveReport.isPending,
    canSave,
    errorMessage: saveReport.isError ? saveReport.error.message : null,
  }
}

function getOdinScore(
  homeScore: number | null,
  awayScore: number | null,
  isOdinHome: boolean | null,
): number | null {
  if (homeScore === null || awayScore === null || isOdinHome === null) {
    return null
  }
  return isOdinHome ? homeScore : awayScore
}

function getOpponentScore(
  homeScore: number | null,
  awayScore: number | null,
  isOdinHome: boolean | null,
): number | null {
  if (homeScore === null || awayScore === null || isOdinHome === null) {
    return null
  }
  return isOdinHome ? awayScore : homeScore
}

function getSavedOtherEventPlayers(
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

function removePlayerFromOtherEventPlayers(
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

function updateGoalDraft(
  goal: GoalDraft,
  targetId: string,
  field: 'scorerId' | 'assisterId',
  value: string | null,
): GoalDraft {
  const isTarget = goal.id === targetId
  const updatedGoal = isTarget ? { ...goal, [field]: value } : goal
  const shouldClearAssister =
    isTarget &&
    field === 'scorerId' &&
    updatedGoal.scorerId === updatedGoal.assisterId
  return shouldClearAssister
    ? { ...updatedGoal, assisterId: null }
    : updatedGoal
}

function updateOtherEventTypePlayers(
  current: OtherEventPlayers,
  type: OtherEventType,
  playerIds: string[],
): OtherEventPlayers {
  switch (type) {
    case 'own_goal':
      return { ...current, own_goal: playerIds }
    case 'yellow_card':
      return { ...current, yellow_card: playerIds }
    case 'red_card':
      return { ...current, red_card: playerIds }
    case 'throwin_failed':
      return { ...current, throwin_failed: playerIds }
    case 'injury':
      return { ...current, injury: playerIds }
  }
}

function addSavedOtherEventPlayer(
  current: OtherEventPlayers,
  type: OtherEventType,
  playerId: number,
) {
  switch (type) {
    case 'own_goal':
      current.own_goal.push(String(playerId))
      return
    case 'yellow_card':
      current.yellow_card.push(String(playerId))
      return
    case 'red_card':
      current.red_card.push(String(playerId))
      return
    case 'throwin_failed':
      current.throwin_failed.push(String(playerId))
      return
    case 'injury':
      current.injury.push(String(playerId))
      return
  }
}

function hasValidGoalDrafts(
  goalDrafts: GoalDraft[],
  odinScore: number,
  selectedPlayerIds: number[],
): boolean {
  if (odinScore === 0) return true
  if (goalDrafts.length !== odinScore) return false
  return goalDrafts.every((goal) => isValidGoalDraft(goal, selectedPlayerIds))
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

function createGoalEvents(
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

function appendOtherEvents(
  events: MatchReportRequest['events'],
  type: OtherEventType,
  otherEventPlayers: OtherEventPlayers,
  allEvents: GameEvent[],
  editingGame: Game | null,
) {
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

function getOtherEventPlayerIds(
  playersByEvent: OtherEventPlayers,
  type: OtherEventType,
): string[] {
  switch (type) {
    case 'own_goal':
      return playersByEvent.own_goal
    case 'yellow_card':
      return playersByEvent.yellow_card
    case 'red_card':
      return playersByEvent.red_card
    case 'throwin_failed':
      return playersByEvent.throwin_failed
    case 'injury':
      return playersByEvent.injury
  }
}
