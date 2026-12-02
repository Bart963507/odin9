import type { FormEvent } from 'react'
import type { Appearance } from '#/features/appearances/appearancesQuery'
import type { EventType, GameEvent } from '#/features/events/eventsQuery'
import type { Game } from '#/features/teamStatistics/gamesQuery'
import type { Player } from '#/features/players/playersQuery'

export type MatchReportDialogProps = {
  opened: boolean
  onClose: () => void
  games: Game[]
  players: Player[]
  editingGame?: Game | null
  appearances: Appearance[]
  events: GameEvent[]
}

export type GoalDraft = {
  id: string
  scorerId: string | null
  assisterId: string | null
  minute: number | null
  assistMinute: number | null
}

export type OtherEventType = Exclude<
  EventType,
  'goal' | 'assist' | 'clean_sheet'
>

export type OtherEventPlayers = Record<OtherEventType, string[]>

export type PlayerOption = {
  value: string
  label: string
}

export type PlayerRoleGroup = {
  role: Player['role']
  positions: {
    position: string
    players: Player[]
  }[]
}

export type MatchReportFormState = {
  editingGame: Game | null
  games: Game[]
  gameId: string | null
  gameOptions: PlayerOption[]
  selectedGame: Game | undefined
  odinScore: number | null
  homeScore: number | string
  awayScore: number | string
  onSelectGame: (gameId: string | null) => void
  onScoreChange: (side: 'home' | 'away', value: number | string) => void
  maxGoalLimitExceeded: boolean
  maxTrackableGoals: number
  players: Player[]
  selectedPlayerIds: number[]
  onTogglePlayer: (playerId: number) => void
  moppieAttendancePlayerIds: number[]
  onToggleMoppieAttendance: (playerId: number) => void
  selectablePlayers: PlayerOption[]
  goalDrafts: GoalDraft[]
  onUpdateGoal: (
    goalId: string,
    field: 'scorerId' | 'assisterId',
    value: string | null,
  ) => void
  otherEventPlayers: OtherEventPlayers
  onUpdateOtherEventPlayers: (type: OtherEventType, playerIds: string[]) => void
  opponentScore: number | null
  automaticCleanSheetPlayer: Player | undefined
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  onCancel: () => void
  isSaving: boolean
  canSave: boolean
  errorMessage: string | null
}
