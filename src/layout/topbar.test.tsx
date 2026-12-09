import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { clearSession } from '../api/client'
import App from '../App'
import { envelope, mockApi, page } from '../test/api'
import { renderWithProviders } from '../test/render'

beforeEach(() => {
  localStorage.clear()
  clearSession()
})

afterEach(() => {
  delete document.documentElement.dataset.theme
  vi.unstubAllGlobals()
})

test('the phone menu reaches every destination, and closes on the way there', async () => {
  mockApi({ 'GET /api/questions/all': () => envelope(200, page([])), 'GET /api/categories/all': () => envelope(200, page([])) })
  renderWithProviders(<App />, '/')

  await userEvent.click(await screen.findByRole('button', { name: 'Menu' }))
  const menu = within(await screen.findByRole('dialog', { name: 'Menu' }))
  for (const name of ['Discover', 'Questions', 'Stories', 'AI advisor', 'Write', 'Search']) expect(menu.getByRole('link', { name })).toBeInTheDocument()
  expect(menu.getByRole('link', { name: 'Get started' })).toHaveAttribute('href', '/sign-up')
  expect(menu.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/sign-in')

  await userEvent.click(menu.getByRole('link', { name: 'AI advisor' }))
  await waitFor(() => expect(screen.getByTestId('path')).toHaveTextContent('/advisor'))
  await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Menu' })).not.toBeInTheDocument())
})

test('the phone tab bar marks the current section and leads to asking', async () => {
  mockApi({ 'GET /api/questions/all': () => envelope(200, page([])), 'GET /api/categories/all': () => envelope(200, page([])) })
  renderWithProviders(<App />, '/questions')

  const tabs = within(await screen.findByRole('navigation', { name: 'Sections' }))
  expect(tabs.getByRole('link', { name: 'Questions' })).toHaveAttribute('aria-current', 'page')
  expect(tabs.getByRole('link', { name: 'Discover' })).not.toHaveAttribute('aria-current')
  expect(tabs.getByRole('link', { name: 'Ask a question' })).toHaveAttribute('href', '/questions/ask')
})

test('the search stays in the bar: typing there searches, and it keeps the words on the results page', async () => {
  mockApi({ 'GET /api/questions/all': () => envelope(200, page([])), 'GET /api/categories/all': () => envelope(200, page([])), 'GET /api/search': () => envelope(200, page([])) })
  renderWithProviders(<App />, '/')

  const field = await screen.findByRole('searchbox', { name: 'Search AgroTrends' })
  expect(field).toHaveAttribute('aria-keyshortcuts', 'Control+K Meta+K')
  await userEvent.click(field)
  // No dialog pops up; the field itself takes the words.
  expect(screen.queryByRole('dialog', { name: 'Search AgroTrends' })).not.toBeInTheDocument()
  await userEvent.type(field, 'boro rice{Enter}')
  await waitFor(() => expect(screen.getByTestId('path')).toHaveTextContent('/search?q=boro%20rice'))
  expect(screen.getByRole('searchbox', { name: 'Search AgroTrends' })).toHaveValue('boro rice')
})

test('below 1024px the search icon and Ctrl+K open the search dialog', async () => {
  mockApi({ 'GET /api/questions/all': () => envelope(200, page([])), 'GET /api/categories/all': () => envelope(200, page([])) })
  renderWithProviders(<App />, '/')

  const icon = await screen.findByRole('button', { name: 'Search' })
  expect(icon).toHaveAttribute('aria-keyshortcuts', 'Control+K Meta+K')
  await userEvent.click(icon)
  const dialog = within(await screen.findByRole('dialog', { name: 'Search AgroTrends' }))
  await userEvent.click(dialog.getByRole('button', { name: 'Close' }))
  await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Search AgroTrends' })).not.toBeInTheDocument())

  // jsdom lays nothing out, so the bar's field counts as hidden and Ctrl+K falls back to the dialog.
  await userEvent.keyboard('{Control>}k{/Control}')
  expect(await screen.findByRole('dialog', { name: 'Search AgroTrends' })).toBeInTheDocument()
})

test('visitors get Ask in the top bar; members get Write beside their Ask', async () => {
  mockApi({ 'GET /api/questions/all': () => envelope(200, page([])), 'GET /api/categories/all': () => envelope(200, page([])) })
  const view = renderWithProviders(<App />, '/questions')
  const bar = within((await screen.findAllByRole('banner'))[0])
  expect(await bar.findByRole('link', { name: 'Ask' })).toHaveAttribute('href', '/questions/ask')
  expect(bar.queryByRole('link', { name: 'Write' })).not.toBeInTheDocument()
  view.unmount()

  localStorage.setItem('agrotrends.refreshToken', 'r0')
  mockApi({
    'POST /api/auth/refresh-token': () => envelope(200, { accessToken: 'a1', refreshToken: 'r1', user: { id: 7, name: 'Rahim Uddin' } }),
    'GET /api/questions/all': () => envelope(200, page([])),
    'GET /api/categories/all': () => envelope(200, page([])),
  })
  renderWithProviders(<App />, '/questions')
  const signedIn = within((await screen.findAllByRole('banner'))[0])
  expect(await signedIn.findByRole('link', { name: 'Write' })).toHaveAttribute('href', '/write')
  expect(signedIn.getByRole('link', { name: 'Ask' })).toHaveAttribute('href', '/questions/ask')
})

test('a signed-in reader reaches their profile from the sidebar and the account menu', async () => {
  localStorage.setItem('agrotrends.refreshToken', 'r0')
  mockApi({
    'POST /api/auth/refresh-token': () => envelope(200, { accessToken: 'a1', refreshToken: 'r1', user: { id: 7, name: 'Rahim Uddin' } }),
    'GET /api/questions/all': () => envelope(200, page([])),
    'GET /api/categories/all': () => envelope(200, page([])),
  })
  renderWithProviders(<App />, '/questions')

  const sidebar = await screen.findByRole('complementary', { name: 'Navigation' })
  expect(await within(sidebar).findByRole('link', { name: 'Your profile' })).toHaveAttribute('href', '/users/7')
  await userEvent.click(await screen.findByRole('button', { name: 'Account' }))
  expect(await screen.findByRole('menuitem', { name: 'Your profile' })).toHaveAttribute('href', '/users/7')
})

test('the phone account sheet dismisses and opens the public profile', async () => {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: query === '(max-width: 767px)' }))
  localStorage.setItem('agrotrends.refreshToken', 'r0')
  mockApi({
    'POST /api/auth/refresh-token': () => envelope(200, { accessToken: 'a1', refreshToken: 'r1', user: { id: 7, name: 'Rahim Uddin' } }),
    'GET /api/users/7/profile': () => envelope(200, { userId: 7, name: 'Rahim Uddin' }),
  })
  renderWithProviders(<App />, '/about')

  const avatar = await screen.findByRole('button', { name: 'Account' })
  await userEvent.click(avatar)
  const sheet = within(await screen.findByRole('dialog', { name: 'Account' }))
  expect(sheet.getByRole('link', { name: 'Settings' })).toHaveAttribute('href', '/settings')
  expect(sheet.getByRole('button', { name: 'Sign out' })).toBeVisible()
  await userEvent.click(sheet.getByRole('button', { name: 'Close' }))
  await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Account' })).not.toBeInTheDocument())
  expect(avatar).toHaveFocus()

  await userEvent.click(avatar)
  await userEvent.click(await screen.findByRole('link', { name: /View public profile/ }))
  expect(await screen.findByRole('heading', { name: 'Rahim Uddin' })).toBeVisible()
  expect(screen.queryByRole('dialog', { name: 'Account' })).not.toBeInTheDocument()
})

test('the sections live in the sidebar only, and the menu button hides it to icons and back', async () => {
  mockApi({ 'GET /api/questions/all': () => envelope(200, page([])), 'GET /api/categories/all': () => envelope(200, page([])) })
  renderWithProviders(<App />, '/questions')

  const sidebar = await screen.findByRole('complementary', { name: 'Navigation' })
  expect(within(sidebar).getByRole('link', { name: 'Questions' })).toHaveAttribute('aria-current', 'page')
  // The top bar no longer repeats the sections.
  expect(within(screen.getByRole('navigation', { name: 'Main' })).queryByRole('link', { name: 'Questions' })).not.toBeInTheDocument()

  const toggle = screen.getByRole('button', { name: 'Hide navigation' })
  expect(toggle).toHaveAttribute('aria-expanded', 'true')
  await userEvent.click(toggle)
  expect(screen.getByRole('button', { name: 'Show navigation' })).toHaveAttribute('aria-expanded', 'false')
  // Hidden to icons, the links are still there and still named.
  expect(within(sidebar).getByRole('link', { name: 'Questions' })).toHaveAttribute('title', 'Questions')
  expect(localStorage.getItem('agrotrends.sidebar')).toBe('closed')
})

test('the sign-in header keeps preferences and a way back', async () => {
  mockApi({})
  renderWithProviders(<App />, '/sign-in')

  expect(await screen.findByRole('heading', { level: 1, name: 'Sign in' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'AgroTrends home' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Back to AgroTrends' })).toHaveAttribute('href', '/')
  expect(screen.queryByRole('complementary', { name: 'Navigation' })).not.toBeInTheDocument()
  expect(screen.queryByRole('searchbox', { name: 'Search AgroTrends' })).not.toBeInTheDocument()
  expect(screen.queryByRole('navigation', { name: 'Sections' })).not.toBeInTheDocument()
})

test('the theme can be switched from the header and the choice is stored', async () => {
  mockApi({})
  renderWithProviders(<App />, '/about')

  const header = within(screen.getByRole('navigation', { name: 'Main' }))
  const footer = within(screen.getByRole('contentinfo'))
  expect(footer.queryByRole('button', { name: 'বাংলা' })).not.toBeInTheDocument()
  expect(footer.queryByRole('button', { name: 'Dark theme' })).not.toBeInTheDocument()

  await userEvent.click(header.getByRole('button', { name: 'Dark theme' }))
  expect(document.documentElement.dataset.theme).toBe('dark')
  expect(localStorage.getItem('agrotrends.theme')).toBe('dark')

  await userEvent.click(header.getByRole('button', { name: 'Light theme' }))
  expect(document.documentElement.dataset.theme).toBeUndefined()
})

test('the branded header offers a safe way back when a page is opened directly', async () => {
  mockApi({ 'GET /api/questions/all': () => envelope(200, page([])), 'GET /api/categories/all': () => envelope(200, page([])) })
  renderWithProviders(<App />, '/stories')

  const header = within(screen.getByRole('banner'))
  expect(header.getByRole('link', { name: 'AgroTrends home' })).toHaveTextContent('AgroTrends')
  await userEvent.click(header.getByRole('button', { name: 'Go back' }))
  expect(screen.getByTestId('path')).toHaveTextContent(/^\/$/)
  expect(header.queryByRole('button', { name: 'Go back' })).not.toBeInTheDocument()
})
