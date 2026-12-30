import { getLang } from '../lib/i18n'
import { ApiError, NETWORK_ERROR_MESSAGE, SERVER_ERROR_MESSAGE } from './errors'
import type { BrowserSession, SessionSchemas } from './types'

/** The envelope around every response body (backend `HttpResponse`). */
interface Envelope<T> {
  status: string
  message: string
  payload: T | null
  success: boolean
}

/** Empty in development (the Vite proxy forwards `/api`); set VITE_API_BASE_URL only for a split deploy. */
const BASE_URL: string = import.meta.env?.VITE_API_BASE_URL ?? ''

const LEGACY_REFRESH_TOKEN_KEY = 'agrotrends.refreshToken'
export const SESSION_KEY = 'agrotrends.session'
const REFRESH_PATH = '/api/auth/refresh-token'

/**
 * Refresh this long before the access token's `exp`. Public reads accept an expired token as an anonymous visitor
 * (no 401), so waiting for a 401 would quietly show "followed by me" and similar as false.
 */
const REFRESH_AHEAD_MS = 60_000

let accessToken: string | null = null
let accessTokenExpiresAt: number | null = null
let boundMarker: string | null = null
let refreshing: { marker: string; promise: Promise<BrowserSession> } | null = null
let onSessionLost: (notice?: string) => void = () => {}

export function getAccessToken(): string | null {
  return boundMarker === readStorage(SESSION_KEY) ? accessToken : null
}

function sessionMarker(): string | null {
  const current = readStorage(SESSION_KEY)
  if (readStorage(LEGACY_REFRESH_TOKEN_KEY) === null) return current
  writeStorage(LEGACY_REFRESH_TOKEN_KEY, null)
  if (current) return current
  writeStorage(SESSION_KEY, '1')
  return readStorage(SESSION_KEY)
}

export function hasStoredSession(): boolean {
  return sessionMarker() !== null
}

export function startSession(tokens: Pick<BrowserSession, 'accessToken'>): void {
  const marker = crypto.getRandomValues(new Uint32Array(4)).join('-')
  writeStorage(LEGACY_REFRESH_TOKEN_KEY, null)
  writeStorage(SESSION_KEY, tokens.accessToken ? marker : null)
  setAccessToken(tokens.accessToken ?? null)
}

function setAccessToken(token: string | null): void {
  accessToken = token
  accessTokenExpiresAt = token ? tokenExpiry(token) : null
  boundMarker = readStorage(SESSION_KEY)
}

export function clearSession(): void {
  writeStorage(SESSION_KEY, null)
  writeStorage(LEGACY_REFRESH_TOKEN_KEY, null)
  forgetAccessToken()
}

export function forgetAccessToken(): void {
  setAccessToken(null)
}

/**
 * Called when the session can't be refreshed any more (expired, revoked, signed out elsewhere). A 403 from the
 * refresh carries a message for the reader (a suspended account), passed on as `notice`.
 */
export function setSessionLostHandler(handler: (notice?: string) => void): void {
  onSessionLost = handler
}

type QueryValue = string | number | boolean | null | undefined

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: unknown
  /** Query string values; null and undefined are left out. */
  params?: Record<string, QueryValue>
  /** Sent as text/plain instead of `body`, for the one endpoint that reads a raw string (category rename). */
  text?: string
  /** Asks for text/html and returns the body as a string (the digest preview); errors still come as the envelope. */
  html?: boolean
  /** Only for public reads whose payload never depends on the caller. */
  anonymous?: boolean
  signal?: AbortSignal
  onUploadProgress?: (percent: number | null) => void
}

/**
 * Calls the API and returns the envelope's payload; throws {@link ApiError} for anything else.
 * A 401 on a non-auth path triggers one refresh (shared by concurrent callers) and one retry.
 * A `FormData` body is sent as multipart; anything else as JSON.
 */
export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  if (options.anonymous) return parse<T>(await send(path, options, false), options.html)
  const marker = readStorage(SESSION_KEY)
  const authenticated = getAccessToken() !== null
  const refreshable = authenticated && !path.startsWith('/api/auth/')
  if (refreshable && isAccessTokenExpiring()) {
    await refreshSession().catch(() => undefined)
  }
  if (authenticated && marker !== readStorage(SESSION_KEY)) {
    throw new ApiError(401, 'Please sign in again.')
  }
  const first = await send(path, options)
  if (authenticated && marker !== readStorage(SESSION_KEY)) {
    throw new ApiError(401, 'Please sign in again.')
  }
  if (first.status === 401 && refreshable && marker === readStorage(SESSION_KEY) && getAccessToken() !== null) {
    try {
      await refreshSession()
    } catch {
      return parse<T>(first, options.html)
    }
    if (marker !== readStorage(SESSION_KEY)) throw new ApiError(401, 'Please sign in again.')
    const retried = await send(path, options)
    if (marker !== readStorage(SESSION_KEY)) throw new ApiError(401, 'Please sign in again.')
    return parse<T>(retried, options.html)
  }
  return parse<T>(first, options.html)
}

async function withBrowserSessionLock<T>(action: () => Promise<T>): Promise<T> {
  if (!navigator.locks) return action()
  return await navigator.locks.request('agrotrends.browser-session', action)
}

async function sessionPost(path: string, body?: unknown, withToken = false): Promise<Response> {
  const csrf = await api<SessionSchemas['CsrfValue']>('/api/auth/csrf', { anonymous: true })
  if (!csrf?.headerName || !csrf.token) throw new ApiError(0, SERVER_ERROR_MESSAGE)
  return send(path, { method: 'POST', body }, withToken, { [csrf.headerName]: csrf.token })
}

export function beginBrowserSession(path: string, body: unknown, linking = false): Promise<BrowserSession> {
  const expected = readStorage(SESSION_KEY)
  return withBrowserSessionLock(async () => {
    if (linking && (readStorage(SESSION_KEY) !== expected || !getAccessToken())) throw new ApiError(401, 'Please sign in again.')
    if (linking && isAccessTokenExpiring()) {
      const marker = sessionMarker()
      if (marker) await doRefresh(marker)
    }
    const result = await parse<BrowserSession>(await sessionPost(path, body, linking))
    if (!result?.accessToken || !result.user) throw new ApiError(0, SERVER_ERROR_MESSAGE)
    startSession(result)
    return result
  })
}

export function endBrowserSession(): Promise<boolean> {
  const expected = readStorage(SESSION_KEY)
  return withBrowserSessionLock(async () => {
    if (readStorage(SESSION_KEY) !== expected || !getAccessToken()) return false
    const marker = sessionMarker()
    if (marker && isAccessTokenExpiring()) await doRefresh(marker)
    const first = await sessionPost('/api/auth/sign-out', undefined, true)
    if (first.status === 401 && marker) {
      await doRefresh(marker)
      await parse(await sessionPost('/api/auth/sign-out', undefined, true))
    } else {
      await parse(first)
    }
    clearSession()
    return true
  })
}

export function refreshSession(): Promise<BrowserSession> {
  const marker = sessionMarker()
  if (!marker || (accessToken !== null && boundMarker !== marker)) {
    return Promise.reject(new ApiError(401, 'Please sign in again.'))
  }
  if (refreshing?.marker === marker) return refreshing.promise
  const promise = withBrowserSessionLock(() => doRefresh(marker)).finally(() => {
    if (refreshing?.promise === promise) refreshing = null
  })
  refreshing = { marker, promise }
  return promise
}

export async function restoreSession(): Promise<BrowserSession | null> {
  if (!hasStoredSession()) return null
  try {
    return await refreshSession()
  } catch {
    return null
  }
}

function isAccessTokenExpiring(now = Date.now()): boolean {
  return getAccessToken() !== null && accessTokenExpiresAt !== null && accessTokenExpiresAt - now <= REFRESH_AHEAD_MS
}

/** The JWT's `exp` in milliseconds, or null when the token can't be read (then only a 401 triggers a refresh). */
export function tokenExpiry(token: string): number | null {
  try {
    const part = token.split('.')[1]
    if (!part) return null
    const json = atob(part.replace(/-/g, '+').replace(/_/g, '/'))
    const exp = (JSON.parse(json) as { exp?: unknown }).exp
    return typeof exp === 'number' ? exp * 1000 : null
  } catch {
    return null
  }
}

async function doRefresh(marker: string): Promise<BrowserSession> {
  if (sessionMarker() !== marker) throw new ApiError(401, 'Please sign in again.')
  try {
    const tokens = await parse<BrowserSession>(await sessionPost(REFRESH_PATH))
    if (!tokens?.accessToken) throw new ApiError(0, SERVER_ERROR_MESSAGE)
    if (sessionMarker() !== marker) throw new ApiError(401, 'Please sign in again.')
    setAccessToken(tokens.accessToken)
    return tokens
  } catch (error) {
    if (error instanceof ApiError && error.status >= 400 && error.status < 500 && sessionMarker() === marker) {
      clearSession()
      onSessionLost(error.status === 403 ? error.message : undefined)
    }
    throw error
  }
}

async function send(path: string, options: RequestOptions, withToken = true, extraHeaders?: Record<string, string>): Promise<Response> {
  const headers: Record<string, string> = { Accept: options.html ? 'text/html' : 'application/json', ...extraHeaders }
  let body: BodyInit | undefined
  if (options.text !== undefined) {
    headers['Content-Type'] = 'text/plain'
    body = options.text
  } else if (options.body instanceof FormData) {
    body = options.body
  } else if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify(options.body)
  }
  const token = withToken ? getAccessToken() : null
  if (token) headers.Authorization = `Bearer ${token}`

  try {
    // The backend's messages follow the reader's language; English is its default, so only Bengali is sent.
    const params = getLang() === 'bn' ? { ...options.params, lang: 'bn' } : options.params
    const url = BASE_URL + path + queryString(params)
    if (options.onUploadProgress && body instanceof FormData) {
      return await sendUpload(url, options.method ?? 'POST', body, headers, options.onUploadProgress)
    }
    return await fetch(url, {
      method: options.method ?? 'GET',
      headers,
      body,
      // The refresh cookie only travels to /api/auth; `include` also sends it to an API on another origin.
      credentials: path.startsWith('/api/auth/') ? 'include' : 'same-origin',
      signal: options.signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new ApiError(0, NETWORK_ERROR_MESSAGE)
  }
}

/** XMLHttpRequest exposes bytes sent for multipart uploads. Authentication and retries stay in api(). */
function sendUpload(url: string, method: string, body: FormData, headers: Record<string, string>, onProgress: (percent: number | null) => void): Promise<Response> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest()
    request.open(method, url)
    for (const [name, value] of Object.entries(headers)) request.setRequestHeader(name, value)
    onProgress(null)
    request.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable && event.total > 0) onProgress(Math.min(99, Math.floor(event.loaded / event.total * 100)))
    })
    request.upload.addEventListener('load', () => onProgress(100))
    request.addEventListener('load', () => {
      if (!request.status) return reject(new ApiError(0, NETWORK_ERROR_MESSAGE))
      const empty = [204, 205, 304].includes(request.status)
      resolve(new Response(empty ? null : request.responseText, { status: request.status }))
    })
    request.addEventListener('error', reject)
    request.addEventListener('timeout', reject)
    request.addEventListener('abort', () => reject(new DOMException('Upload aborted', 'AbortError')))
    request.send(body)
  })
}

export function queryString(params?: Record<string, QueryValue>): string {
  if (!params) return ''
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') search.append(key, String(value))
  }
  const text = search.toString()
  return text ? `?${text}` : ''
}

async function parse<T>(response: Response, html = false): Promise<T> {
  if (html && response.ok) return (await response.text()) as T
  let envelope: Envelope<T> | null = null
  try {
    envelope = (await response.json()) as Envelope<T>
  } catch {
    envelope = null
  }

  if (response.ok && envelope?.success !== false) {
    return (envelope?.payload ?? null) as T
  }

  // A 503 is a known, temporary state (the AI service is down) whose message is written for people; keep it.
  if (response.status >= 500 && response.status !== 503) {
    const errorId = (envelope?.payload as { errorId?: string } | null)?.errorId ?? null
    throw new ApiError(response.status, SERVER_ERROR_MESSAGE, errorId)
  }
  throw new ApiError(response.status, envelope?.message || SERVER_ERROR_MESSAGE)
}

function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function writeStorage(key: string, value: string | null): void {
  try {
    if (value) localStorage.setItem(key, value)
    else localStorage.removeItem(key)
  } catch {
    // Storage blocked (private mode): the session lasts until reload.
  }
}
