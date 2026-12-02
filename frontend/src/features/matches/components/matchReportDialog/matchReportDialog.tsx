import { Alert, Modal } from '@mantine/core'
import type { MatchReportDialogProps } from './matchReportTypes'
import { MatchReportForm } from './matchReportForm'
import { useMatchReportForm } from './useMatchReportForm'
import classes from './matchReportDialog.module.css'

export function MatchReportDialog(props: MatchReportDialogProps) {
  const form = useMatchReportForm(props)
  const isAddingWithoutGames =
    form.editingGame === null && form.games.length === 0

  return (
    <Modal
      opened={props.opened}
      onClose={form.onCancel}
      title={
        form.editingGame === null
          ? 'Wedstrijdverslag toevoegen'
          : 'Wedstrijdverslag aanpassen'
      }
      classNames={{
        content: classes.content,
        body: classes.body,
      }}
      closeOnClickOutside={!form.isSaving}
      closeOnEscape={!form.isSaving}
      withCloseButton={!form.isSaving}
    >
      {isAddingWithoutGames ? (
        <Alert className={classes.emptyAlert}>
          Er zijn geen wedstrijden zonder uitslag om in te vullen.
        </Alert>
      ) : (
        <MatchReportForm {...form} />
      )}
    </Modal>
  )
}
