import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { clearSession } from '../../api/client'
import type { BlogResponse } from '../../api/types'
import App from '../../App'
import { envelope, mockApi, page } from '../../test/api'
import { renderWithProviders } from '../../test/render'

function story(id: number, title: string): BlogResponse {
  return { id, slug: `s-${id}`, title, content: '<p>x</p>', author: { authorId: 1, name: 'Nasrin' }, agri: {} }
}

beforeEach(() => {
  localStorage.clear()
  clearSession()
})

afterEach(() => vi.unstubAllGlobals())

test('results show matching topics and stories', async () => {
  const api = mockApi({
    'GET /api/blogs/search': () => envelope(200, { ...page([story(1, 'Rice blast and nitrogen'), story(2, 'Boro rice')]), totalElements: 2 }),
    'GET /api/tags': () => envelope(200, ['rice', 'rice blast']),
  })
  renderWithProviders(<App />, '/search?q=Rice&type=stories')

  expect(await screen.findByRole('link', { name: 'Rice blast and nitrogen' })).toBeInTheDocument()
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Results for Rice')
  const topics = await screen.findByRole('region', { name: 'Matching tags' })
  expect(within(topics).getByRole('link', { name: 'rice blast' })).toHaveAttribute('href', '/tags/rice%20blast')
  const searchCall = api.mock.calls.map(([url]) => new URL(String(url), 'http://x')).find((url) => url.pathname === '/api/blogs/search')!
  expect(searchCall.searchParams.get('q')).toBe('Rice')
  expect(api.mock.calls.some(([url]) => String(url) === '/api/tags?q=rice')).toBe(true)
})

test('no results suggest asking instead', async () => {
  mockApi({ 'GET /api/blogs/search': () => envelope(200, page([])), 'GET /api/tags': () => envelope(200, []) })
  renderWithProviders(<App />, '/search?q=quinoa&type=stories')

  expect(await screen.findByRole('heading', { name: 'No stories match “quinoa”' })).toBeInTheDocument()
  expect(within(screen.getByRole('main')).getByRole('link', { name: 'Ask a question' })).toHaveAttribute('href', '/questions/ask')
})

test('an empty search asks for words and offers topics, without searching', async () => {
  const api = mockApi({ 'GET /api/tags': () => envelope(200, ['jute']) })
  renderWithProviders(<App />, '/search')

  expect(screen.getByRole('heading', { name: 'Search AgroTrends' })).toBeInTheDocument()
  expect(await screen.findByRole('link', { name: 'jute' })).toBeInTheDocument()
  expect(api.mock.calls.some(([url]) => String(url).startsWith('/api/blogs/search'))).toBe(false)
})

test('searching again from the page updates the URL and results', async () => {
  mockApi({
    'GET /api/blogs/search': (url) => envelope(200, page([story(1, `About ${url.searchParams.get('q')}`)])),
    'GET /api/tags': () => envelope(200, []),
  })
  renderWithProviders(<App />, '/search?q=rice&type=stories')
  await screen.findByRole('link', { name: 'About rice' })

  const field = within(screen.getByRole('main')).getByRole('searchbox', { name: 'Search questions and stories' })
  expect(field).toHaveValue('rice')
  await userEvent.clear(field)
  await userEvent.type(field, 'jute aphids')
  await userEvent.click(within(screen.getByRole('main')).getByRole('button', { name: 'Search' }))

  await waitFor(() => expect(screen.getByTestId('path')).toHaveTextContent('/search?q=jute%20aphids&type=stories'))
  await waitFor(() => expect(screen.getByRole('link', { name: 'About jute aphids' })).toBeInTheDocument())
})

test('questions come first, found by phrase', async () => {
  const api = mockApi({
    'GET /api/questions/search': () =>
      envelope(200, page([{ questionId: 4, title: 'Yellow boro seedlings', content: 'After the cold', authorName: 'Karim', answerCount: 2, score: 3 }])),
    'GET /api/tags': () => envelope(200, []),
  })
  renderWithProviders(<App />, '/search?q=%22yellow%20seedlings%22')

  const link = await screen.findByRole('link', { name: 'Yellow boro seedlings' })
  expect(link).toHaveAttribute('href', '/questions/4')
  expect(screen.getByRole('link', { name: 'Questions', current: 'page' })).toBeInTheDocument()
  const sent = api.mock.calls.map(([url]) => new URL(String(url), 'http://x')).find((url) => url.pathname === '/api/questions/search')!
  expect(sent.searchParams.get('q')).toBe('"yellow seedlings"')
})

test('a failed question search can be retried without re-entering the term', async () => {
  let failed = true
  mockApi({
    'GET /api/questions/search': () => failed ? envelope(503, null, 'Search is unavailable') : envelope(200, page([])),
    'GET /api/tags': () => envelope(200, []),
  })
  renderWithProviders(<App />, '/search?q=rice')

  expect(await screen.findByRole('alert')).toHaveTextContent('Search is unavailable')
  failed = false
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
  expect(await screen.findByRole('heading', { name: 'No questions match “rice”' })).toBeInTheDocument()
})

test('a failed next page keeps the questions already read and retries only the next page', async () => {
  let failed = true
  const first = { questionId: 1, title: 'Growing rice in pots' }
  const second = { questionId: 2, title: 'Watering rice seedlings' }
  const api = mockApi({
    'GET /api/questions/search': (url) => url.searchParams.get('pageNo') === '0'
      ? envelope(200, page([first], 0, false))
      : failed ? envelope(503, null) : envelope(200, page([second], 1)),
    'GET /api/tags': () => envelope(200, []),
  })
  renderWithProviders(<App />, '/search?q=rice')

  const link = await screen.findByRole('link', { name: first.title })
  await userEvent.click(screen.getByRole('button', { name: 'Show more questions' }))
  expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't load more questions.")
  expect(link).toBeVisible()
  failed = false
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
  expect(await screen.findByRole('link', { name: second.title })).toBeVisible()
  expect(api.mock.calls.filter(([url]) => String(url).includes('/api/questions/search') && String(url).includes('pageNo=0'))).toHaveLength(1)
})
