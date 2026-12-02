import { Alert, Button, Select } from '@mantine/core'
import { formatMatchDate } from '#/features/matches/matches'
import type { MatchReportFormState } from './matchReportTypes'
import { MatchReportEventsSection } from './matchReportEventsSection'
import { MatchReportGoalsSection } from './matchReportGoalsSection'
import { MatchReportLineupSection } from './matchReportLineupSection'
import { MatchReportScoreSection } from './matchReportScoreSection'
import classes from './matchReportForm.module.css'

export function MatchReportForm({
  editingGame,
  gameOptions,
  gameId,
  selectedGame,
  homeScore,
  awayScore,
  onSelectGame,
  onScoreChange,
  maxGoalLimitExceeded,
  maxTrackableGoals,
  players,
  selectedPlayerIds,
  onTogglePlayer,
  moppieAttendancePlayerIds,
  onToggleMoppieAttendance,
  selectablePlayers,
  goalDrafts,
  onUpdateGoal,
  otherEventPlayers,
  onUpdateOtherEventPlayers,
  odinScore,
  opponentScore,
  automaticCleanSheetPlayer,
  onSubmit,
  onCancel,
  isSaving,
  canSave,
  errorMessage,
}: MatchReportFormState) {
  const canShowGoalFields = odinScore !== null && odinScore > 0
  const canShowOtherEvents = odinScore !== null && opponentScore !== null

  return (
    <form className={classes.form} onSubmit={onSubmit}>
      {editingGame === null ? (
        <Select
          className={classes.gameSelect}
          label="Wedstrijd"
          placeholder="Kies een wedstrijd"
          data={gameOptions}
          value={gameId}
          onChange={onSelectGame}
          searchable
          required
        />
      ) : (
        <p className={classes.gameTitle}>
          {formatMatchDate(editingGame.date)} · {editingGame.home} –{' '}
          {editingGame.away}
        </p>
      )}
      {selectedGame !== undefined && (
        <div className={classes.sections}>
          <MatchReportScoreSection
            home={selectedGame.home}
            away={selectedGame.away}
            homeScore={homeScore}
            awayScore={awayScore}
            onScoreChange={onScoreChange}
            maxGoalLimitExceeded={maxGoalLimitExceeded}
            maxTrackableGoals={maxTrackableGoals}
          />
          <MatchReportLineupSection
            players={players}
            selectedPlayerIds={selectedPlayerIds}
            onTogglePlayer={onTogglePlayer}
            moppieAttendancePlayerIds={moppieAttendancePlayerIds}
            onToggleMoppieAttendance={onToggleMoppieAttendance}
          />
          {canShowGoalFields && (
            <MatchReportGoalsSection
              goalDrafts={goalDrafts}
              selectablePlayers={selectablePlayers}
              onUpdateGoal={onUpdateGoal}
            />
          )}
          {opponentScore === 0 && automaticCleanSheetPlayer !== undefined && (
            <Alert className={classes.cleanSheetAlert}>
              Er wordt automatisch een clean sheet voor{' '}
              {automaticCleanSheetPlayer.firstName}{' '}
              {automaticCleanSheetPlayer.lastName} vastgelegd.
            </Alert>
          )}
          {canShowOtherEvents && (
            <MatchReportEventsSection
              opponentScore={opponentScore}
              otherEventPlayers={otherEventPlayers}
              hasSelectedPlayers={selectedPlayerIds.length > 0}
              selectablePlayers={selectablePlayers}
              onUpdatePlayers={onUpdateOtherEventPlayers}
            />
          )}
          {errorMessage !== null && (
            <Alert className={classes.errorAlert} role="alert">
              {errorMessage}
            </Alert>
          )}
          <div className={classes.actions}>
            <Button
              className={classes.cancelButton}
              onClick={onCancel}
              disabled={isSaving}
            >
              Annuleren
            </Button>
            <Button
              className={classes.saveButton}
              type="submit"
              loading={isSaving}
              disabled={!canSave}
            >
              Wedstrijdverslag opslaan
            </Button>
          </div>
        </div>
      )}
    </form>
  )
}
