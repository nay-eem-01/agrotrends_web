import { useQueryClient, type QueryClient } from '@tanstack/react-query'
import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useEffect } from 'react'
import { Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { clearSession, getAccessToken, hasStoredSession } from '../../api/client'
import App from '../../App'
import { csrfResponse, mockApi, page } from '../../test/api'
import { renderWithProviders } from '../../test/render'
import { RequireAuth } from './RequireAuth'
import { useSession } from './session'

function envelope(status: number, payload: unknown, message = 'OK') {
  return new Response(JSON.stringify({ status: String(status), message, payload, success: status < 400 }), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

const tokens = { accessToken: 'a1', tokenType: 'Bearer', user: { id: 1, name: 'Nasrin Akter', email: 'nasrin@farm.bd' } }
const fetchMock = vi.fn<typeof fetch>()

beforeEach(() => {
  vi.stubGlobal('fetch', (input: RequestInfo | URL, init?: RequestInit) => {
    if (input === '/api/auth/csrf') return Promise.resolve(csrfResponse())
    return fetchMock(input, init)
  })
  localStorage.clear()
  clearSession()
})

afterEach(() => {
  fetchMock.mockReset()
  vi.unstubAllGlobals()
})

function body(call: number): unknown {
  return JSON.parse((fetchMock.mock.calls[call][1] as RequestInit).body as string)
}

test('signing in stores the session and goes back where the reader was', async () => {
  fetchMock.mockResolvedValueOnce(envelope(200, tokens))
  renderWithProviders(<App />, '/sign-in?next=%2Fstories%2Fboro-rice')

  await userEvent.type(await screen.findByLabelText('E-mail'), ' nasrin@farm.bd ')
  await userEvent.type(screen.getByLabelText('Password'), 'Paddy2026!')
  await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))

  await waitFor(() => expect(screen.getByTestId('path')).toHaveTextContent('/stories/boro-rice'))
  expect(fetchMock.mock.calls[0][0]).toBe('/api/auth/sign-in')
  expect(body(0)).toEqual({ identifier: 'nasrin@farm.bd', password: 'Paddy2026!' })
  expect(fetchMock.mock.calls[0][1]?.headers).toMatchObject({ 'X-CSRF-TOKEN': 'test-csrf-proof' })
  expect(getAccessToken()).toBe('a1')
  // The refresh token stays in its HttpOnly cookie; only the fact of a session is kept here.
  expect(localStorage.getItem('agrotrends.refreshToken')).toBeNull()
  expect(localStorage.getItem('agrotrends.session')).toMatch(/^\d+(-\d+){3}$/)
  expect(await screen.findByRole('button', { name: 'Account' })).toBeInTheDocument()
})

test('a rejected sign-in shows the server message', async () => {
  fetchMock.mockResolvedValueOnce(envelope(401, null, 'Invalid email or password.'))
  renderWithProviders(<App />, '/sign-in')

  await userEvent.type(await screen.findByLabelText('E-mail'), 'nasrin@farm.bd')
  await userEvent.type(screen.getByLabelText('Password'), 'wrong')
  await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))

  expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password.')
  await waitFor(() => expect(screen.getByTestId('path')).toHaveTextContent('/sign-in'))
})

test('an empty sign-in form is checked before anything is sent', async () => {
  renderWithProviders(<App />, '/sign-in')
  await userEvent.click(await screen.findByRole('button', { name: 'Sign in' }))

  expect(screen.getByLabelText('E-mail')).toHaveAccessibleDescription('Enter a valid e-mail address.')
  expect(screen.getByLabelText('Password')).toHaveAccessibleDescription('Enter your password.')
  expect(fetchMock).not.toHaveBeenCalled()
})

test('signing up shows the resend action and leaves the visitor signed out', async () => {
  fetchMock.mockResolvedValueOnce(envelope(200, tokens.user)).mockResolvedValueOnce(envelope(200, null))
  renderWithProviders(<App />, '/sign-up')

  await userEvent.type(await screen.findByLabelText('Full name'), ' Nasrin Akter ')
  await userEvent.type(screen.getByLabelText('E-mail'), 'nasrin@farm.bd')
  await userEvent.type(screen.getByLabelText('Password'), 'Paddy2026!')
  await userEvent.click(screen.getByRole('button', { name: 'Create account' }))

  expect(await screen.findByRole('heading', { name: 'Check your e-mail' })).toBeInTheDocument()
  expect(screen.getByText(/Open the confirmation link we sent to nasrin@farm.bd/)).toBeInTheDocument()
  expect(screen.queryByLabelText('Password')).not.toBeInTheDocument()
  expect(getAccessToken()).toBeNull()
  expect(hasStoredSession()).toBe(false)
  expect(fetchMock.mock.calls[0][0]).toBe('/api/auth/sign-up')
  expect(body(0)).toEqual({ name: 'Nasrin Akter', email: 'nasrin@farm.bd', password: 'Paddy2026!' })
  expect(fetchMock).toHaveBeenCalledTimes(1)

  await userEvent.click(screen.getByRole('button', { name: 'Send a new link' }))
  expect(await screen.findByText('If the address is registered, a new link is on its way.')).toBeInTheDocument()
  expect(fetchMock.mock.calls[1][0]).toBe('/api/auth/resend-verification')
  expect(body(1)).toEqual({ email: 'nasrin@farm.bd' })
})

test('sign-up checks the password rule before sending', async () => {
  renderWithProviders(<App />, '/sign-up')

  await userEvent.type(await screen.findByLabelText('Password'), 'paddy2026')
  expect(screen.getByText('Fair')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Create account' }))

  expect(screen.getByLabelText('Password')).toHaveAccessibleDescription('Include a capital letter, a number and a symbol.')
  expect(fetchMock).not.toHaveBeenCalled()
})

test('a duplicate e-mail leaves the visitor on the form with an error', async () => {
  fetchMock.mockResolvedValueOnce(envelope(400, null, 'User already exists with email.'))
  renderWithProviders(<App />, '/sign-up?next=%2Fquestions')

  await userEvent.type(await screen.findByLabelText('Full name'), 'Karim')
  await userEvent.type(screen.getByLabelText('E-mail'), 'karim@farm.bd')
  await userEvent.type(screen.getByLabelText('Password'), 'Jute2026#')
  await userEvent.click(screen.getByRole('button', { name: 'Create account' }))

  expect(await screen.findByRole('alert')).toHaveTextContent('User already exists with email.')
  expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/sign-in?next=%2Fquestions')
  expect(screen.getByLabelText('E-mail')).toHaveValue('karim@farm.bd')
  expect(fetchMock).toHaveBeenCalledTimes(1)
})

test('a stored session is restored on load', async () => {
  localStorage.setItem('agrotrends.refreshToken', 'r0')
  const api = mockApi({
    'POST /api/auth/refresh-token': () => envelope(200, tokens),
    'GET /api/feed/following': () => envelope(200, page([])),
  })
  renderWithProviders(<App />, '/')

  expect(await screen.findByRole('button', { name: 'Account' })).toBeInTheDocument()
  expect(screen.queryByRole('link', { name: 'Get started' })).not.toBeInTheDocument()
  const refresh = api.mock.calls.find(([url]) => url === '/api/auth/refresh-token')!
  expect(refresh[1]).toMatchObject({ method: 'POST', credentials: 'include', headers: { 'X-CSRF-TOKEN': 'test-csrf-proof' } })
  expect(refresh[1]?.body).toBeUndefined()
})

test('signing out ends the session on the server and here', async () => {
  localStorage.setItem('agrotrends.refreshToken', 'r0')
  const api = mockApi({
    'POST /api/auth/refresh-token': () => envelope(200, tokens),
    'GET /api/feed/following': () => envelope(200, page([])),
    'GET /api/feed/latest': () => envelope(200, page([])),
    'POST /api/auth/sign-out': () => envelope(200, null, 'You are signed out.'),
  })
  renderWithProviders(<App />, '/')

  await userEvent.click(await screen.findByRole('button', { name: 'Account' }))
  expect(await screen.findByText('nasrin@farm.bd')).toBeInTheDocument()
  await userEvent.click(await screen.findByRole('menuitem', { name: 'Sign out' }))

  expect(await screen.findByRole('link', { name: 'Get started' })).toBeInTheDocument()
  const logout = api.mock.calls.find(([url]) => url === '/api/auth/sign-out')
  expect(logout?.[1]).toMatchObject({ method: 'POST', headers: { Authorization: 'Bearer a1', 'X-CSRF-TOKEN': 'test-csrf-proof' } })
  expect(hasStoredSession()).toBe(false)
  expect(getAccessToken()).toBeNull()
})

function Guarded() {
  return (
    <Routes>
      <Route element={<RequireAuth />}>
        <Route path="/settings" element={<h1>Settings</h1>} />
      </Route>
    </Routes>
  )
}

test('a protected screen sends a visitor to sign-in with the way back', async () => {
  renderWithProviders(<Guarded />, '/settings?tab=profile')
  await waitFor(() => expect(screen.getByTestId('path')).toHaveTextContent('/sign-in?next=%2Fsettings%3Ftab%3Dprofile'))
})

test('a protected screen waits for the session to restore', async () => {
  localStorage.setItem('agrotrends.refreshToken', 'r0')
  fetchMock.mockResolvedValueOnce(envelope(200, tokens))
  renderWithProviders(<Guarded />, '/settings')

  const loading = screen.getByRole('status', { name: 'Loading page' })
  expect(loading.parentElement?.querySelector('[data-slot="skeleton"]')).toBeInTheDocument()
  expect(screen.queryByRole('heading', { name: 'Settings' })).not.toBeInTheDocument()
  expect(await screen.findByRole('heading', { name: 'Settings' })).toBeInTheDocument()
  await waitFor(() => expect(screen.getByTestId('path')).toHaveTextContent('/settings'))
})

test('changing accounts in another tab clears the old cache before restoring the next account', async () => {
  localStorage.setItem('agrotrends.session', 'first-session')
  let next = tokens
  let client: QueryClient | undefined
  mockApi({ 'POST /api/auth/refresh-token': () => envelope(200, next) })

  function Probe() {
    const queryClient = useQueryClient()
    useEffect(() => { client = queryClient }, [queryClient])
    const { user } = useSession()
    return <p>{user?.email ?? 'Signed out'}</p>
  }

  renderWithProviders(<Probe />)
  expect(await screen.findByText(tokens.user.email)).toBeInTheDocument()
  client?.setQueryData(['reader-private'], 'first reader’s draft')
  next = { ...tokens, accessToken: 'a2', user: { id: 2, name: 'Joya', email: 'joya@example.org' } }

  function change(marker: string | null) {
    act(() => {
      if (marker) localStorage.setItem('agrotrends.session', marker)
      else localStorage.removeItem('agrotrends.session')
      window.dispatchEvent(new StorageEvent('storage', {
        key: 'agrotrends.session', newValue: marker, storageArea: localStorage,
      }))
    })
  }

  change('second-session')
  expect(client?.getQueryData(['reader-private'])).toBeUndefined()
  expect(screen.queryByText(tokens.user.email)).not.toBeInTheDocument()
  expect(await screen.findByText(next.user.email)).toBeInTheDocument()
  expect(getAccessToken()).toBe('a2')
  change(null)
  expect(await screen.findByText('Signed out')).toBeInTheDocument()
  expect(getAccessToken()).toBeNull()
})

test('Escape closes the account menu and returns focus to it', async () => {
  localStorage.setItem('agrotrends.refreshToken', 'r0')
  mockApi({ 'POST /api/auth/refresh-token': () => envelope(200, tokens), 'GET /api/feed/following': () => envelope(200, page([])), 'GET /api/tags': () => envelope(200, []) })
  renderWithProviders(<App />, '/')

  const button = await screen.findByRole('button', { name: 'Account' })
  await userEvent.click(button)
  expect(await screen.findByRole('menuitem', { name: 'Sign out' })).toBeInTheDocument()
  await userEvent.keyboard('{Escape}')
  await waitFor(() => expect(screen.queryByRole('menuitem', { name: 'Sign out' })).not.toBeInTheDocument())
  expect(button).toHaveFocus()
})

test('phone-only credentials stay unavailable in the launch form', async () => {
  renderWithProviders(<App />, '/sign-in')
  await userEvent.type(await screen.findByLabelText('E-mail'), '01712345678')
  await userEvent.type(screen.getByLabelText('Password'), 'Paddy2026!')
  await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))
  expect(screen.getByLabelText('E-mail')).toHaveAccessibleDescription('Enter a valid e-mail address.')
  expect(fetchMock).not.toHaveBeenCalled()
})

test('the sign-in page says what you get and switches to Bengali before typing', async () => {
  renderWithProviders(<App />, '/sign-in')

  const panel = await screen.findByRole('complementary', { name: 'Why join AgroTrends' })
  expect(panel).toHaveTextContent('Verified experts')
  const header = within(screen.getByRole('banner'))
  await userEvent.click(header.getByRole('button', { name: 'বাংলা' }))
  expect(await screen.findByRole('complementary', { name: 'কেন AgroTrends-এ যোগ দেবেন' })).toBeInTheDocument()
  expect(document.documentElement.lang).toBe('bn')
  await userEvent.click(header.getByRole('button', { name: 'English' }))
})

test('the password can be shown and registration uses e-mail only', async () => {
  const { unmount } = renderWithProviders(<App />, '/sign-in')
  const password = await screen.findByLabelText('Password')
  expect(password).toHaveAttribute('type', 'password')
  await userEvent.click(screen.getByRole('button', { name: 'Show password' }))
  expect(password).toHaveAttribute('type', 'text')
  expect(screen.getByRole('link', { name: 'Forgot your password?' })).toHaveAttribute('href', '/forgot-password')
  unmount()

  renderWithProviders(<App />, '/sign-up')
  expect(await screen.findByLabelText('E-mail')).toBeRequired()
  expect(screen.queryByLabelText('Mobile number')).not.toBeInTheDocument()
  expect(screen.queryByText('Continue with Google')).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Create account' }))
  expect(screen.getByLabelText('E-mail')).toHaveAccessibleDescription('Enter a valid e-mail address.')
  expect(fetchMock).not.toHaveBeenCalled()
})
