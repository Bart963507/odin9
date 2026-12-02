import { z } from 'zod'

const AUTH_TOKEN_STORAGE_KEY = 'odin9-auth-token'
const MATCH_REPORT_ACCESS_TOKEN_STORAGE_KEY = 'odin9-match-report-access-token'

export type AuthToken = {
  token: string
  expiresAt: string
}

const storedAuthTokenSchema = z.object({
  token: z.string(),
  expiresAt: z.iso.datetime({ offset: true }),
})

let currentAuthToken: AuthToken | null = readStoredAuthToken(
  AUTH_TOKEN_STORAGE_KEY,
)
let currentMatchReportAccessToken: AuthToken | null = readStoredAuthToken(
  MATCH_REPORT_ACCESS_TOKEN_STORAGE_KEY,
)

export function saveAuthToken(authToken: AuthToken): void {
  clearMatchReportAccessToken()
  currentAuthToken = authToken
  tryStorage(
    (storage) =>
      storage.setItem(AUTH_TOKEN_STORAGE_KEY, JSON.stringify(authToken)),
    undefined,
  )
}

export function clearAuthToken(): void {
  currentAuthToken = null
  currentMatchReportAccessToken = null
  tryStorage((storage) => {
    storage.removeItem(AUTH_TOKEN_STORAGE_KEY)
    storage.removeItem(MATCH_REPORT_ACCESS_TOKEN_STORAGE_KEY)
  }, undefined)
}

export function saveMatchReportAccessToken(accessToken: AuthToken): void {
  currentMatchReportAccessToken = accessToken
  tryStorage(
    (storage) =>
      storage.setItem(
        MATCH_REPORT_ACCESS_TOKEN_STORAGE_KEY,
        JSON.stringify(accessToken),
      ),
    undefined,
  )
}

export function readValidAuthToken(): string | null {
  return currentAuthToken === null || hasExpired(currentAuthToken)
    ? null
    : currentAuthToken.token
}

export function authorizationHeader(): Record<string, string> {
  const token = readValidAuthToken()

  return token === null ? {} : { Authorization: `Bearer ${token}` }
}

export function readValidMatchReportAccessToken(): string | null {
  return currentMatchReportAccessToken === null ||
    hasExpired(currentMatchReportAccessToken)
    ? null
    : currentMatchReportAccessToken.token
}

export function matchReportAuthorizationHeader(): Record<string, string> {
  const token = readValidMatchReportAccessToken()

  return token === null ? {} : { 'X-Match-Report-Token': token }
}

function clearMatchReportAccessToken(): void {
  currentMatchReportAccessToken = null
  tryStorage(
    (storage) => storage.removeItem(MATCH_REPORT_ACCESS_TOKEN_STORAGE_KEY),
    undefined,
  )
}

function readStoredAuthToken(storageKey: string): AuthToken | null {
  const storedValue = tryStorage((storage) => storage.getItem(storageKey), null)
  const parsed =
    storedValue === null
      ? null
      : storedAuthTokenSchema.safeParse(parseJson(storedValue))
  return parsed?.success ? parsed.data : null
}

function tryStorage<T>(action: (storage: Storage) => T, fallback: T): T {
  let result = fallback
  try {
    result = action(localStorage)
  } catch {
    result = fallback
  }
  return result
}

function parseJson(value: string): unknown {
  let result: unknown = null
  try {
    result = JSON.parse(value)
  } catch {
    result = null
  }
  return result
}

function hasExpired(authToken: AuthToken): boolean {
  return Date.parse(authToken.expiresAt) <= Date.now()
}
