import { Button, Text } from '@mantine/core'
import { useState } from 'react'
import type { AuthToken } from '#/features/auth/authToken'
import {
  readValidMatchReportAccessToken,
  saveMatchReportAccessToken,
} from '#/features/auth/authToken'
import { MatchReportPasswordDialog } from '#/features/matches/components/matchReportPasswordDialog/matchReportPasswordDialog'
import type { Player } from '#/features/players/playersQuery'
import { ProfileSection } from '../profileSection/profileSection'
import { PlayerAttributesEditor } from './playerAttributesEditor'
import { PlayerRatingList } from './playerRatingList'
import classes from './playerAttributesSection.module.css'

type PlayerAttributesSectionProps = {
  player: Player
}

export function PlayerAttributesSection({
  player,
}: PlayerAttributesSectionProps) {
  const [editorOpened, setEditorOpened] = useState(false)
  const [editorVersion, setEditorVersion] = useState(0)
  const [passwordDialogOpened, setPasswordDialogOpened] = useState(false)

  const facts = [
    {
      key: 'heightCm',
      label: 'Lengte',
      value: formatMeasure(player.heightCm, 'cm'),
    },
    {
      key: 'weightKg',
      label: 'Gewicht',
      value: formatMeasure(player.weightKg, 'kg'),
    },
    { key: 'bmi', label: 'BMI', value: player.bmi?.toFixed(1) ?? '—' },
    {
      key: 'age',
      label: 'Leeftijd',
      value: player.age === null ? '—' : `${player.age} jaar`,
    },
    {
      key: 'relationshipStatus',
      label: 'Relatiestatus',
      value: player.relationshipStatus || '—',
    },
  ]

  function showEditor() {
    setEditorVersion((current) => current + 1)
    setEditorOpened(true)
  }

  function openEditor() {
    const hasAccess = readValidMatchReportAccessToken() !== null
    if (hasAccess) {
      showEditor()
    } else {
      setPasswordDialogOpened(true)
    }
  }

  function closeEditor() {
    setEditorOpened(false)
  }

  function onPasswordVerified(accessToken: AuthToken) {
    saveMatchReportAccessToken(accessToken)
    setPasswordDialogOpened(false)
    showEditor()
  }

  return (
    <>
      <ProfileSection
        title="Spelersattributen"
        headerAction={
          <Button variant="white" color="navy.7" onClick={openEditor}>
            Aanpassen
          </Button>
        }
      >
        <div className={classes.facts}>
          {facts.map((fact) => (
            <div className={classes.fact} key={fact.key}>
              <Text size="xs" c="dimmed">
                {fact.label}
              </Text>
              <Text size="sm" fw={600}>
                {fact.value}
              </Text>
            </div>
          ))}
        </div>
        <PlayerRatingList player={player} />
      </ProfileSection>
      <PlayerAttributesEditor
        key={editorVersion}
        player={player}
        opened={editorOpened}
        onClose={closeEditor}
      />
      <MatchReportPasswordDialog
        opened={passwordDialogOpened}
        onClose={() => setPasswordDialogOpened(false)}
        onVerified={onPasswordVerified}
      />
    </>
  )
}

function formatMeasure(value: number | null, unit: string): string {
  return value === null
    ? '—'
    : `${value.toLocaleString('nl-NL', { maximumFractionDigits: 1 })} ${unit}`
}
