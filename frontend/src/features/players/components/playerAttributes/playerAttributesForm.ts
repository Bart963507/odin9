import type { Player } from '#/features/players/playersQuery'
import type { PlayerAttributesInput } from '#/features/players/playerAttributesRequest'

type EditableRatingKey =
  | 'hairiness'
  | 'aggression'
  | 'selfControl'
  | 'speed'
  | 'thirdHalfWork'
  | 'tackling'
  | 'trainingReadiness'

export type DraftValue = number | string

export type PlayerAttributesDraft = {
  [Key in keyof PlayerAttributesInput]: Key extends
    'relationshipStatus' | 'dateOfBirth'
    ? string
    : DraftValue
}

type RatingField = {
  key: EditableRatingKey
  label: string
  value: (draft: PlayerAttributesDraft) => DraftValue
  update: (
    draft: PlayerAttributesDraft,
    value: DraftValue,
  ) => PlayerAttributesDraft
}

export const editableRatingFields = [
  {
    key: 'hairiness',
    label: 'Harigheid',
    value: (draft: PlayerAttributesDraft) => draft.hairiness,
    update: (draft: PlayerAttributesDraft, value: DraftValue) => ({
      ...draft,
      hairiness: value,
    }),
  },
  {
    key: 'aggression',
    label: 'Agressie',
    value: (draft: PlayerAttributesDraft) => draft.aggression,
    update: (draft: PlayerAttributesDraft, value: DraftValue) => ({
      ...draft,
      aggression: value,
    }),
  },
  {
    key: 'selfControl',
    label: 'Zelfbeheersing',
    value: (draft: PlayerAttributesDraft) => draft.selfControl,
    update: (draft: PlayerAttributesDraft, value: DraftValue) => ({
      ...draft,
      selfControl: value,
    }),
  },
  {
    key: 'speed',
    label: 'Snelheid',
    value: (draft: PlayerAttributesDraft) => draft.speed,
    update: (draft: PlayerAttributesDraft, value: DraftValue) => ({
      ...draft,
      speed: value,
    }),
  },
  {
    key: 'thirdHalfWork',
    label: 'Derdehelft-inzet',
    value: (draft: PlayerAttributesDraft) => draft.thirdHalfWork,
    update: (draft: PlayerAttributesDraft, value: DraftValue) => ({
      ...draft,
      thirdHalfWork: value,
    }),
  },
  {
    key: 'tackling',
    label: 'Tackelen',
    value: (draft: PlayerAttributesDraft) => draft.tackling,
    update: (draft: PlayerAttributesDraft, value: DraftValue) => ({
      ...draft,
      tackling: value,
    }),
  },
  {
    key: 'trainingReadiness',
    label: 'Trainingsbereidheid',
    value: (draft: PlayerAttributesDraft) => draft.trainingReadiness,
    update: (draft: PlayerAttributesDraft, value: DraftValue) => ({
      ...draft,
      trainingReadiness: value,
    }),
  },
] as const satisfies readonly RatingField[]

export function createPlayerAttributesDraft(
  player: Player,
): PlayerAttributesDraft {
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

export function toPlayerAttributesInput(
  draft: PlayerAttributesDraft,
): PlayerAttributesInput | null {
  const parsedDateOfBirth = parseDateOfBirth(draft.dateOfBirth)
  const heightCm = parseOptionalNumber(draft.heightCm)
  const weightKg = parseOptionalNumber(draft.weightKg)
  const hairiness = parseOptionalNumber(draft.hairiness)
  const aggression = parseOptionalNumber(draft.aggression)
  const selfControl = parseOptionalNumber(draft.selfControl)
  const speed = parseOptionalNumber(draft.speed)
  const thirdHalfWork = parseOptionalNumber(draft.thirdHalfWork)
  const tackling = parseOptionalNumber(draft.tackling)
  const trainingReadiness = parseOptionalNumber(draft.trainingReadiness)
  const attributes: PlayerAttributesInput = {
    heightCm: heightCm.value,
    weightKg: weightKg.value,
    dateOfBirth: parsedDateOfBirth.value,
    relationshipStatus: draft.relationshipStatus.trim() || null,
    hairiness: hairiness.value,
    aggression: aggression.value,
    selfControl: selfControl.value,
    speed: speed.value,
    thirdHalfWork: thirdHalfWork.value,
    tackling: tackling.value,
    trainingReadiness: trainingReadiness.value,
  }
  const isValid =
    parsedDateOfBirth.valid &&
    heightCm.valid &&
    weightKg.valid &&
    hairiness.valid &&
    aggression.valid &&
    selfControl.valid &&
    speed.valid &&
    thirdHalfWork.valid &&
    tackling.valid &&
    trainingReadiness.valid

  return isValid ? attributes : null
}

function parseOptionalNumber(value: DraftValue): {
  valid: boolean
  value: number | null
} {
  const parsed = value === '' ? null : Number(value)
  const valid = parsed === null || Number.isFinite(parsed)
  return { valid, value: valid ? parsed : null }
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
  const match =
    trimmedValue === ''
      ? null
      : /^(\d{2})([/-])(\d{2})\2(\d{4})$/.exec(trimmedValue)
  const day = match === null ? 0 : Number(match[1])
  const month = match === null ? 0 : Number(match[3])
  const year = match === null ? 0 : Number(match[4])
  const isLeapYear = year % 400 === 0 || (year % 4 === 0 && year % 100 !== 0)
  const daysInMonth =
    month === 2
      ? isLeapYear
        ? 29
        : 28
      : [4, 6, 9, 11].includes(month)
        ? 30
        : 31
  const validDate =
    match !== null &&
    year >= 1 &&
    month >= 1 &&
    month <= 12 &&
    day >= 1 &&
    day <= daysInMonth
  const isEmpty = trimmedValue === ''

  return {
    valid: isEmpty || validDate,
    value: validDate ? `${match[4]}-${match[3]}-${match[1]}` : null,
  }
}
