import {
  Alert,
  Button,
  Modal,
  Paper,
  PasswordInput,
  Stack,
  Title,
} from '@mantine/core'
import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import type { FormEvent } from 'react'
import type { AuthToken } from '#/features/auth/authToken'
import { verifyMatchReportPassword } from '#/features/matches/matchReportRequest'
import classes from './matchReportPasswordDialog.module.css'

type MatchReportPasswordDialogProps = {
  opened: boolean
  onClose: () => void
  onVerified: (accessToken: AuthToken) => void
}

export function MatchReportPasswordDialog({
  opened,
  onClose,
  onVerified,
}: MatchReportPasswordDialogProps) {
  const [password, setPassword] = useState('')
  const verification = useMutation({
    mutationFn: verifyMatchReportPassword,
    onSuccess: (accessToken) => {
      setPassword('')
      onVerified(accessToken)
    },
  })

  function close() {
    setPassword('')
    verification.reset()
    onClose()
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    verification.mutate(password)
  }

  return (
    <Modal
      opened={opened}
      onClose={close}
      classNames={{
        content: classes.content,
        body: classes.body,
      }}
      closeOnClickOutside={!verification.isPending}
      closeOnEscape={!verification.isPending}
      withCloseButton={!verification.isPending}
    >
      <Paper
        component="form"
        onSubmit={submit}
        className={classes.card}
        withBorder
        shadow="sm"
        radius="md"
        p="xl"
      >
        <Stack gap="md">
          <img
            src={`${import.meta.env.BASE_URL}logo.png`}
            alt="V.V. Odin logo"
            className={classes.logo}
          />
          <Title order={2} ta="center">
            Odin 9
          </Title>
          <PasswordInput
            label="Wachtwoord"
            value={password}
            onChange={(event) => {
              setPassword(event.currentTarget.value)
              if (verification.isError) verification.reset()
            }}
            maxLength={128}
            autoComplete="off"
            autoFocus
            required
          />
          {verification.isError && (
            <Alert color="red" role="alert">
              {verification.error.message}
            </Alert>
          )}
          <Button
            type="submit"
            loading={verification.isPending}
            disabled={password.length === 0}
            fullWidth
          >
            Doorgaan
          </Button>
        </Stack>
      </Paper>
    </Modal>
  )
}
