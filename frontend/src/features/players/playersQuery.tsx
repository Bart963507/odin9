import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import { apiConfig } from '#/config/apiConfig'
import { UnauthorizedError } from '#/features/auth/authErrors'
import { authorizationHeader } from '#/features/auth/authToken'

export enum PlayerRole {
  Goalkeeper = 'Doelman',
  Defender = 'Verdediger',
  Midfielder = 'Middenvelder',
  Forward = 'Aanvaller',
}

export type PlayerAttributes = {
  heightCm: number | null
  weightKg: number | null
  bmi: number | null
  dateOfBirth: string | null
  age: number | null
  relationshipStatus: string | null
  hairiness: number | null
  aggression: number | null
  selfControl: number | null
  speed: number | null
  thirdHalfWork: number | null
  tackling: number | null
  trainingReadiness: number | null
  moppieScore: number
  moppieScoreMax: number
}

export type Player = PlayerAttributes & {
  id: number
  firstName: string
  lastName: string
  role: PlayerRole
  position: string
  shirtNumber: number | null
}

const playerResponseSchema = z.object({
  id: z.number(),
  first_name: z.string(),
  last_name: z.string(),
  role: z.enum(PlayerRole),
  position: z.string(),
  number: z.number().nullable(),
  height_cm: z.number().nullable(),
  weight_kg: z.number().nullable(),
  bmi: z.number().nullable(),
  date_of_birth: z.iso.date().nullable(),
  age: z.number().nullable(),
  relationship_status: z.string().nullable(),
  hairiness: z.number().nullable(),
  aggression: z.number().nullable(),
  self_control: z.number().nullable(),
  speed: z.number().nullable(),
  third_half_work: z.number().nullable(),
  tackling: z.number().nullable(),
  training_readiness: z.number().nullable(),
  moppie_score: z.number().int().nonnegative(),
  moppie_score_max: z.number().int().nonnegative(),
})

type PlayerResponse = z.infer<typeof playerResponseSchema>

export const playersQueryOptions = queryOptions({
  queryKey: ['players'],
  queryFn: ({ signal }) => fetchPlayers({ signal }),
})

async function fetchPlayers({
  signal,
}: {
  signal: AbortSignal
}): Promise<Player[]> {
  const response = await fetch(apiConfig.players, {
    signal,
    headers: authorizationHeader(),
  })

  if (response.status === 401) {
    throw new UnauthorizedError()
  }

  if (!response.ok) {
    throw new Error(
      `Failed to fetch players: ${response.status} ${response.statusText}`,
    )
  }

  const players = z.array(playerResponseSchema).parse(await response.json())

  return players.map(toPlayer)
}

function toPlayer(response: PlayerResponse): Player {
  return {
    id: response.id,
    firstName: response.first_name,
    lastName: response.last_name,
    role: response.role,
    position: response.position,
    shirtNumber: response.number,
    heightCm: response.height_cm,
    weightKg: response.weight_kg,
    bmi: response.bmi,
    dateOfBirth: response.date_of_birth,
    age: response.age,
    relationshipStatus: response.relationship_status,
    hairiness: response.hairiness,
    aggression: response.aggression,
    selfControl: response.self_control,
    speed: response.speed,
    thirdHalfWork: response.third_half_work,
    tackling: response.tackling,
    trainingReadiness: response.training_readiness,
    moppieScore: response.moppie_score,
    moppieScoreMax: response.moppie_score_max,
  }
}
