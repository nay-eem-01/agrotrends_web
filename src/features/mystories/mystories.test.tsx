import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { clearSession } from '../../api/client'
import type { StorySummary } from '../../api/types'
import App from '../../App'
import { saveLocalDraft } from '../../lib/draft'
import { envelope, mockApi, page } from '../../test/api'
import { useOctober2026 } from '../../test/dates'
import { openMoreActions, renderWithProviders } from '../../test/render'

function signedInAs(user: object) {
  localStorage.setItem('agrotrends.refreshToken', 'r0')
  return { 'POST /api/auth/refresh-token': () => envelope(200, { accessToken: 'a1', refreshToken: 'r1', user }) }
}
const author = { id: 9, name: 'Nasrin', authorId: 3 }
const draft: StorySummary = { id: 80, slug: 'd', title: 'Jute retting', status: 'DRAFT', updatedAt: '2026-10-08T06:00:00Z', readingTimeMinutes: 2 }
const live: StorySummary = { id: 81, slug: 'live-one', title: 'Hilsa runs', status: 'PUBLISHED', publishedAt: '2026-10-07T06:00:00Z' }

beforeEach(() => {
  localStorage.clear()
  clearSession()
})

afterEach(() => vi.unstubAllGlobals())

test('drafts list the server drafts and the one on this device', async () => {
  useOctober2026()
  saveLocalDraft({ title: 'Boro notes', html: '<p>x</p>' })
  const api = mockApi({ ...signedInAs(author), 'GET /api/blogs/me/drafts': () => envelope(200, page([draft])) })
  renderWithProviders(<App />, '/me/stories')

  expect(await screen.findByRole('link', { name: 'Jute retting' })).toHaveAttribute('href', '/write/80')
  expect(screen.getByText('Edited Oct 8 · 2 min read')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Boro notes' })).toHaveAttribute('href', '/write')
  const sent = new URL(String(api.mock.calls.find(([url]) => String(url).startsWith('/api/blogs/me/drafts'))![0]), 'http://x')
  expect(sent.searchParams.get('sortBy')).toBe('lastModifiedDate')
})

test('published lists live stories and puts editing in More actions', async () => {
  mockApi({
    ...signedInAs(author),
    'GET /api/authors/me': () => envelope(200, { authorId: 3, name: 'Nasrin' }),
    'GET /api/blogs/all/author/3': () => envelope(200, page([live])),
  })
  renderWithProviders(<App />, '/me/stories?tab=published')

  const storyLink = await screen.findByRole('link', { name: 'Hilsa runs' })
  expect(storyLink).toHaveAttribute('href', '/stories/live-one')
  const row = storyLink.closest('li')!
  expect(within(row).queryByRole('link', { name: /Edit/ })).not.toBeInTheDocument()
  expect(within(row).queryByRole('button', { name: /Delete/ })).not.toBeInTheDocument()
  const menu = await openMoreActions(row)
  expect(menu.getByRole('menuitem', { name: 'Edit' })).toHaveAttribute('href', '/write/81')
  expect(menu.getByRole('menuitem', { name: 'Delete' })).toBeInTheDocument()
})

test('deleting asks first, then removes the story', async () => {
  let drafts = [draft]
  const api = mockApi({
    ...signedInAs(author),
    'GET /api/blogs/me/drafts': () => envelope(200, page(drafts)),
    'DELETE /api/blogs/id/80/delete': () => {
      drafts = []
      return envelope(200, null)
    },
  })
  renderWithProviders(<App />, '/me/stories')

  const user = userEvent.setup()
  const row = (await screen.findByRole('link', { name: 'Jute retting' })).closest('li')!
  await user.click((await openMoreActions(row, user)).getByRole('menuitem', { name: 'Delete' }))
  expect(within(row).getByText(/Delete “Jute retting”\?/)).toBeInTheDocument()
  await user.click(within(row).getByRole('button', { name: 'Keep it' }))
  expect(api.mock.calls.some(([, init]) => init?.method === 'DELETE')).toBe(false)

  await user.click((await openMoreActions(row, user)).getByRole('menuitem', { name: 'Delete' }))
  await user.click(within(row).getByRole('button', { name: 'Delete story' }))
  await waitFor(() => expect(screen.getByText(/No drafts/)).toBeInTheDocument())
})

test('an account with nothing published yet sees an empty published tab', async () => {
  mockApi({ ...signedInAs({ id: 10, name: 'Karim', authorId: null }), 'GET /api/authors/me': () => envelope(200, { name: 'Karim' }) })
  renderWithProviders(<App />, '/me/stories?tab=published')
  expect(await screen.findByText('Nothing published yet. Your published stories appear here.')).toBeInTheDocument()
})

test('a draft opened from the list loads its body by id, as lists carry only an excerpt', async () => {
  mockApi({
    ...signedInAs(author),
    'GET /api/blogs/me/drafts': () => envelope(200, page([{ ...draft, excerpt: 'Retting starts…' }])),
    'GET /api/blogs/id/80': () => envelope(200, { ...draft, content: '<p>Retting starts when the stems soften.</p>' }),
  })
  renderWithProviders(<App />, '/me/stories')

  await userEvent.click(await screen.findByRole('link', { name: 'Jute retting' }))
  expect(await screen.findByRole('textbox', { name: 'Story' })).toHaveTextContent('Retting starts when the stems soften.')
})
