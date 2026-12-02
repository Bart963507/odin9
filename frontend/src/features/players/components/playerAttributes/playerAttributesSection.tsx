import {
  Alert,
  Button,
  Modal,
  NumberInput,
  Paper,
  SimpleGrid,
  Text,
  TextInput,
  Title,
} from '@mantine/core'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import type { FormEvent } from 'react'
import type { AuthToken } from '#/features/auth/authToken'
import {
  readValidMatchReportAccessToken,
  saveMatchReportAccessToken,
} from '#/features/auth/authToken'
import { MatchReportPasswordDialog } from '#/features/matches/components/matchReportPasswordDialog/matchReportPasswordDialog'
import type { Player, PlayerAttributes } from '#/features/players/playersQuery'
import { updatePlayerAttributes } from '#/features/players/playerAttributesRequest'
import type { PlayerAttributesInput } from '#/features/players/playerAttributesRequest'
import classes from './playerAttributesSection.module.css'

type PlayerAttributesSectionProps = {
  player: Player
}

type RatingKey = keyof Pick<
  PlayerAttributes,
  | 'hairiness'
  | 'aggression'
  | 'selfControl'
  | 'speed'
  | 'thirdHalfWork'
  | 'tackling'
  | 'trainingReadiness'
  | 'moppieScore'
>

type EditableRatingKey = Exclude<RatingKey, 'moppieScore'>

type NumericKey = Exclude<
  keyof PlayerAttributesInput,
  'dateOfBirth' | 'relationshipStatus'
>

type DraftValue = number | string

type PlayerAttributesDraft = {
  [Key in keyof PlayerAttributesInput]: Key extends 'relationshipStatus'
    ? string
    : Key extends 'dateOfBirth'
      ? string
      : DraftValue
}

type RatingOption = {
  key: RatingKey
  label: string
}

const editableRatingOptions = [
  { key: 'hairiness', label: 'Harigheid' },
  { key: 'aggression', label: 'Agressie' },
  { key: 'selfControl', label: 'Zelfbeheersing' },
  { key: 'speed', label: 'Snelheid' },
  { key: 'thirdHalfWork', label: 'Derdehelft-inzet' },
  { key: 'tackling', label: 'Tackelen' },
  { key: 'trainingReadiness', label: 'Trainingsbereidheid' },
] as const satisfies readonly {
  key: EditableRatingKey
  label: string
}[]

const ratingOptions = [
  ...editableRatingOptions,
  { key: 'moppieScore', label: 'Moppie-score (seizoen)' },
] as const satisfies readonly RatingOption[]

export function PlayerAttributesSection({
  player,
}: PlayerAttributesSectionProps) {
  const queryClient = useQueryClient()
  const [editorOpened, setEditorOpened] = useState(false)
  const [passwordDialogOpened, setPasswordDialogOpened] = useState(false)
  const [draft, setDraft] = useState<PlayerAttributesDraft>(() =>
    createDraft(player),
  )
  const [validationError, setValidationError] = useState<string | null>(null)
  const saveAttributes = useMutation({
    mutationFn: (attributes: PlayerAttributesInput) =>
      updatePlayerAttributes(player.id, attributes),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['players'] })
      setEditorOpened(false)
    },
  })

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

  function openEditor() {
    if (readValidMatchReportAccessToken() === null) {
      setPasswordDialogOpened(true)
      return
    }

    showEditor()
  }

  function showEditor() {
    setDraft(createDraft(player))
    setValidationError(null)
    saveAttributes.reset()
    setEditorOpened(true)
  }

  function onPasswordVerified(accessToken: AuthToken) {
    saveMatchReportAccessToken(accessToken)
    setPasswordDialogOpened(false)
    showEditor()
  }

  function closeEditor() {
    setEditorOpened(false)
    setValidationError(null)
    saveAttributes.reset()
  }

  function updateNumber(key: NumericKey, value: DraftValue) {
    setDraft((current) => ({ ...current, [key]: value }))
    setValidationError(null)
    if (saveAttributes.isError) saveAttributes.reset()
  }

  function updateRelationshipStatus(value: string) {
    setDraft((current) => ({ ...current, relationshipStatus: value }))
    setValidationError(null)
    if (saveAttributes.isError) saveAttributes.reset()
  }

  function updateDateOfBirth(value: string) {
    setDraft((current) => ({ ...current, dateOfBirth: value }))
    setValidationError(null)
    if (saveAttributes.isError) saveAttributes.reset()
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const attributes = toPlayerAttributesInput(draft)
    if (attributes === null) {
      setValidationError(
        'Controleer de ingevulde waarden en gebruik dd/mm/yyyy of dd-mm-yyyy voor de geboortedatum.',
      )
      return
    }
    setValidationError(null)
    saveAttributes.mutate(attributes)
  }

  return (
    <>
      <Paper withBorder className={classes.section}>
        <div className={classes.header}>
          <div>
            <Title order={3}>Spelersattributen</Title>
          </div>
          <Button variant="light" onClick={openEditor}>
            Aanpassen
          </Button>
        </div>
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
        <div className={classes.ratingList}>
          {ratingOptions.map((option) => {
            const value = normalizeRating(player[option.key])
            const accessibleValue =
              value === null ? 'niet ingevuld' : `${value} van 99`

            return (
              <div className={classes.ratingRow} key={option.key}>
                <Text size="sm" fw={600} className={classes.ratingLabel}>
                  {option.label}
                </Text>
                <div
                  className={`${classes.gauge} ${
                    value === null ? classes.gaugeUnset : ''
                  }`}
                  role="img"
                  aria-label={`${option.label}: ${accessibleValue}`}
                >
                  <div
                    className={`${classes.gaugeArc} ${
                      option.key === 'hairiness' ? classes.hairinessArc : ''
                    }`}
                  />
                  {value !== null && (
                    <div
                      className={classes.needle}
                      style={{
                        transform: `rotate(${needleRotation(value)}deg)`,
                      }}
                    />
                  )}
                  <div className={classes.gaugeHub} />
                </div>
              </div>
            )
          })}
        </div>
      </Paper>
      <Modal
        opened={editorOpened}
        onClose={closeEditor}
        title={`Attributen aanpassen · ${player.firstName} ${player.lastName}`}
        classNames={{
          content: classes.modalContent,
          body: classes.modalBody,
        }}
        closeOnClickOutside={!saveAttributes.isPending}
        closeOnEscape={!saveAttributes.isPending}
        withCloseButton={!saveAttributes.isPending}
      >
        <form className={classes.form} onSubmit={submit}>
          <Title order={4}>Basisgegevens</Title>
          <SimpleGrid cols={{ base: 1, sm: 2 }}>
            <NumberInput
              label="Lengte (cm)"
              value={draft.heightCm}
              onChange={(value) => updateNumber('heightCm', value)}
              min={100}
              max={250}
              decimalScale={1}
              step={0.1}
            />
            <NumberInput
              label="Gewicht (kg)"
              value={draft.weightKg}
              onChange={(value) => updateNumber('weightKg', value)}
              min={20}
              max={300}
              decimalScale={1}
              step={0.1}
            />
            <TextInput
              label="Geboortedatum"
              description="Gebruik dd/mm/yyyy of dd-mm-yyyy. De leeftijd wordt automatisch berekend."
              placeholder="dd/mm/yyyy"
              maxLength={10}
              value={draft.dateOfBirth}
              onChange={(event) => updateDateOfBirth(event.currentTarget.value)}
            />
            <TextInput
              label="Relatiestatus"
              value={draft.relationshipStatus}
              onChange={(event) =>
                updateRelationshipStatus(event.currentTarget.value)
              }
              maxLength={50}
            />
          </SimpleGrid>
          <Title order={4}>Ratings (1–99)</Title>
          <SimpleGrid cols={{ base: 1, sm: 2 }}>
            {editableRatingOptions.map((option) => (
              <NumberInput
                key={option.key}
                label={option.label}
                value={draft[option.key]}
                onChange={(value) => updateNumber(option.key, value)}
                min={1}
                max={99}
                allowDecimal={false}
              />
            ))}
          </SimpleGrid>
          {(validationError !== null || saveAttributes.isError) && (
            <Alert color="red" role="alert">
              {validationError ??
                saveAttributes.error?.message ??
                'Spelersattributen opslaan mislukt.'}
            </Alert>
          )}
          <div className={classes.actions}>
            <Button
              variant="default"
              onClick={closeEditor}
              disabled={saveAttributes.isPending}
            >
              Annuleren
            </Button>
            <Button type="submit" loading={saveAttributes.isPending}>
              Opslaan
            </Button>
          </div>
        </form>
      </Modal>
      <MatchReportPasswordDialog
        opened={passwordDialogOpened}
        onClose={() => setPasswordDialogOpened(false)}
        onVerified={onPasswordVerified}
      />
    </>
  )
}

function createDraft(player: Player): PlayerAttributesDraft {
  return {
    heightCm: player.heightCm ?? '',
    weightKg: player.weightKg ?? '',
    dateOfBirth:
      player.dateOfBirth === null ? '' : formatDateOfBirth(player.dateOfBirth),
    relationshipStatus: player.relationshipStatus ?? '',
    hairiness: player.hairiness ?? '',
    aggression: player.aggression ?? '',
    selfControl: player.selfControl ?? '',
    speed: player.speed ?? '',
    thirdHalfWork: player.thirdHalfWork ?? '',
    tackling: player.tackling ?? '',
    trainingReadiness: player.trainingReadiness ?? '',
  }
}

function toPlayerAttributesInput(
  draft: PlayerAttributesDraft,
): PlayerAttributesInput | null {
  const parsedDateOfBirth = parseDateOfBirth(draft.dateOfBirth)
  const parsed = {
    heightCm: parseOptionalNumber(draft.heightCm),
    weightKg: parseOptionalNumber(draft.weightKg),
    hairiness: parseOptionalNumber(draft.hairiness),
    aggression: parseOptionalNumber(draft.aggression),
    selfControl: parseOptionalNumber(draft.selfControl),
    speed: parseOptionalNumber(draft.speed),
    thirdHalfWork: parseOptionalNumber(draft.thirdHalfWork),
    tackling: parseOptionalNumber(draft.tackling),
    trainingReadiness: parseOptionalNumber(draft.trainingReadiness),
  }
  if (
    !parsedDateOfBirth.valid ||
    Object.values(parsed).some((value) => !value.valid)
  ) {
    return null
  }

  return {
    heightCm: parsed.heightCm.value,
    weightKg: parsed.weightKg.value,
    dateOfBirth: parsedDateOfBirth.value,
    relationshipStatus: draft.relationshipStatus.trim() || null,
    hairiness: parsed.hairiness.value,
    aggression: parsed.aggression.value,
    selfControl: parsed.selfControl.value,
    speed: parsed.speed.value,
    thirdHalfWork: parsed.thirdHalfWork.value,
    tackling: parsed.tackling.value,
    trainingReadiness: parsed.trainingReadiness.value,
  }
}

function parseOptionalNumber(value: DraftValue) {
  if (value === '') return { valid: true, value: null }
  const parsed = Number(value)
  return Number.isFinite(parsed)
    ? { valid: true, value: parsed }
    : { valid: false, value: null }
}

function formatMeasure(value: number | null, unit: string): string {
  return value === null
    ? '—'
    : `${value.toLocaleString('nl-NL', { maximumFractionDigits: 1 })} ${unit}`
}

function formatDateOfBirth(value: string): string {
  const [year, month, day] = value.split('-')
  return `${day}/${month}/${year}`
}

function parseDateOfBirth(value: string): {
  valid: boolean
  value: string | null
} {
  const trimmedValue = value.trim()
  if (trimmedValue === '') return { valid: true, value: null }

  const match = /^(\d{2})([/-])(\d{2})\2(\d{4})$/.exec(trimmedValue)
  if (match === null) return { valid: false, value: null }

  const day = Number(match[1])
  const month = Number(match[3])
  const year = Number(match[4])
  if (year < 1 || month < 1 || month > 12) {
    return { valid: false, value: null }
  }

  const isLeapYear = year % 400 === 0 || (year % 4 === 0 && year % 100 !== 0)
  const daysInMonth = [
    31,
    isLeapYear ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ][month - 1]
  if (day < 1 || day > daysInMonth) {
    return { valid: false, value: null }
  }

  return {
    valid: true,
    value: `${match[4]}-${match[3]}-${match[1]}`,
  }
}

function normalizeRating(value: number | null): number | null {
  if (value === null) return null
  return Math.min(99, Math.max(1, value))
}

function needleRotation(value: number): number {
  return -90 + ((value - 1) / 98) * 180
}
