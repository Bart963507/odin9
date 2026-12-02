import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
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
  appendOtherEvents,
  createGoalEvents,
  getSavedOtherEventPlayers,
  hasValidGoalDrafts,
  removePlayerFromOtherEventPlayers,
  updateGoalDraft,
  updateOtherEventTypePlayers,
} from './matchReportFormHelpers'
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
    if (opened && editingGame !== null) {
      const gameAppearances = appearances.filter(
        (appearance) => appearance.gameId === editingGame.id,
      )
      const gameEvents = events.filter(
        (event) => event.gameId === editingGame.id,
      )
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
    }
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
    if (canSave) {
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
  const scoresAreValid =
    homeScore !== null && awayScore !== null && isOdinHome !== null
  return scoresAreValid ? (isOdinHome ? homeScore : awayScore) : null
}

function getOpponentScore(
  homeScore: number | null,
  awayScore: number | null,
  isOdinHome: boolean | null,
): number | null {
  const scoresAreValid =
    homeScore !== null && awayScore !== null && isOdinHome !== null
  return scoresAreValid ? (isOdinHome ? awayScore : homeScore) : null
}
