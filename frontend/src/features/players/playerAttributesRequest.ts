import { apiConfig } from '#/config/apiConfig'
import { UnauthorizedError } from '#/features/auth/authErrors'
import {
  authorizationHeader,
  matchReportAuthorizationHeader,
} from '#/features/auth/authToken'
import type { PlayerAttributes } from './playersQuery'

export type PlayerAttributesInput = Omit<
  PlayerAttributes,
  'age' | 'bmi' | 'moppieScore' | 'moppieScoreMax'
>

export async function updatePlayerAttributes(
  playerId: number,
  attributes: PlayerAttributesInput,
): Promise<void> {
  const response = await fetch(`${apiConfig.players}/${playerId}/attributes`, {
    method: 'PUT',
    headers: {
      ...authorizationHeader(),
      ...matchReportAuthorizationHeader(),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(toApiAttributes(attributes)),
  })

  if (response.status === 401) {
    throw new UnauthorizedError()
  }

  if (!response.ok) {
    const details = await response.text()
    throw new Error(
      `Spelersattributen opslaan mislukt (${response.status}): ${details || response.statusText}`,
    )
  }
}

function toApiAttributes(attributes: PlayerAttributesInput) {
  return {
    height_cm: attributes.heightCm,
    weight_kg: attributes.weightKg,
    date_of_birth: attributes.dateOfBirth,
    relationship_status: attributes.relationshipStatus,
    hairiness: attributes.hairiness,
    aggression: attributes.aggression,
    self_control: attributes.selfControl,
    speed: attributes.speed,
    third_half_work: attributes.thirdHalfWork,
    tackling: attributes.tackling,
    training_readiness: attributes.trainingReadiness,
  }
}
