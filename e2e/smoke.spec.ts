import { expect, test, type Page } from '@playwright/test'

const email = process.env.E2E_EMAIL
const password = process.env.E2E_PASSWORD

async function signIn(page: Page) {
  await page.goto('/sign-in')
  await page.getByLabel('E-mail or phone number', { exact: true }).fill(email!)
  await page.getByLabel('Password', { exact: true }).fill(password!)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByRole('button', { name: /Account/ })).toBeVisible()
}

test('the mobile Stories header shows the leaf, name, and a way home', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('/stories')
  const header = page.getByRole('banner')
  const home = header.getByRole('link', { name: 'AgroTrends home' })
  await expect(home.locator('svg')).toBeVisible()
  await expect(home.getByText('AgroTrends', { exact: true })).toBeVisible()
  await expect(header.getByRole('button', { name: 'Menu' })).toBeInViewport({ ratio: 1 })
  await header.getByRole('button', { name: 'Go back' }).click()
  await expect(page).toHaveURL(/\/$/)
})

test('a visitor opens a published story from Discover', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'What farmers are asking' })).toBeVisible()
  await page.getByRole('link', { name: 'All stories', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Stories' })).toBeVisible()
  const first = page.locator('main article h2 a').first()
  await expect(first).toBeVisible()
  const title = await first.innerText()
  await first.click()
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()
  await expect(page.getByRole('heading', { name: /^Responses/ })).toBeVisible()
})

test('a visitor browses questions, search and the advisor', async ({ page }) => {
  await page.goto('/questions')
  await expect(page.getByRole('heading', { level: 1, name: 'Questions' })).toBeVisible()
  await page.goto('/search?q=rice')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Results for')
  await page.goto('/advisor')
  await expect(page.getByRole('button', { name: 'Sign in to ask' })).toBeVisible()
})

test.describe('touch search on a narrow phone', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 320, height: 690 } })

  test('opens from the header, dismisses by touch, and wraps long search terms', async ({ page }) => {
    await page.goto('/questions')
    const search = page.getByRole('button', { name: 'Search', exact: true })
    await expect(search).toBeInViewport({ ratio: 1 })
    await search.tap()
    const dialog = page.getByRole('dialog', { name: 'Search AgroTrends' })
    await dialog.getByRole('button', { name: 'Close' }).tap()
    await expect(dialog).toBeHidden()
    await search.tap()
    const term = 'seedlings'.repeat(10)
    const field = dialog.getByRole('searchbox')
    await field.fill(term)
    await field.press('Enter')

    const heading = page.getByRole('heading', { level: 1, name: `Results for ${term}` })
    await expect(heading).toBeVisible()
    expect(await heading.evaluate((element) => element.scrollWidth)).toBeLessThanOrEqual(await heading.evaluate((element) => element.clientWidth))
  })
})

test('the keyboard skip link focuses the main landmark below the header', async ({ page }) => {
  await page.goto('/')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('main')).toBeFocused()
})

test('switching mobile sections starts the next page at the top', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 690 })
  await page.goto('/')
  const sections = page.getByRole('navigation', { name: 'Sections' })
  const questions = sections.getByRole('link', { name: 'Questions' })
  await questions.click()
  await expect(page.getByRole('heading', { level: 1, name: 'Questions' })).toBeVisible()
  await sections.getByRole('link', { name: 'Discover' }).click()
  await page.getByRole('contentinfo').scrollIntoViewIfNeeded()
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0)
  await questions.click()
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
})

test('a shared grow guide filter applies while the group options are unavailable', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('agrotrends.lang', 'en'))
  await page.route('**/api/grow-guide-groups', (route) => route.abort())
  const firstCatalogRequest = page.waitForRequest((request) => new URL(request.url()).pathname === '/api/grow-guides')
  await page.goto('/guides?kind=PLANT&group=FRUIT')
  expect(new URL((await firstCatalogRequest).url()).searchParams.get('group')).toBe('FRUIT')
  await expect(page.getByRole('combobox', { name: 'Guide group' })).toContainText('Fruits')
  await expect(page.getByRole('alert')).toContainText('Could not load guide groups.')
})

test('grow guide filters use the shared picker and clearing search keeps the selected filters', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 })
  await page.addInitScript(() => localStorage.setItem('agrotrends.lang', 'en'))
  await page.goto('/guides?kind=PLANT&group=FRUIT&q=guava')

  const spaces = page.getByRole('combobox', { name: 'Suitable spaces' })
  await spaces.press('Enter')
  await page.getByRole('option', { name: 'Balcony', exact: true }).click()
  await expect(spaces).toContainText('Balcony')

  await page.getByRole('button', { name: 'Clear search' }).press('Enter')
  const field = page.getByRole('searchbox', { name: 'Search grow guides' })
  await expect(field).toHaveValue('')
  await expect(field).toBeFocused()
  await expect(page.getByRole('combobox', { name: 'Guide group' })).toContainText('Fruits')
  await expect(spaces).toContainText('Balcony')
  await expect(page).toHaveURL(/\/guides\?kind=PLANT&group=FRUIT&setup=BALCONY$/)

  await page.goBack()
  await expect(field).toHaveValue('guava')
})

test('the interface switches to Bengali and back', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'বাংলা' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'bn')
  await expect(page.getByRole('link', { name: 'প্রশ্ন' }).first()).toBeVisible()
  await page.getByRole('button', { name: 'English' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
})

test.describe('signed in', () => {
  test.skip(!email || !password, 'Set E2E_EMAIL and E2E_PASSWORD (a confirmed account) to run these')

  test('a member writes, publishes and deletes a story', async ({ page }) => {
    await signIn(page)
    const title = `Smoke test ${Date.now()}`
    await page.goto('/write')
    await page.getByRole('textbox', { name: 'Title', exact: true }).fill(title)
    await page.getByRole('textbox', { name: 'Story' }).fill('Written by the smoke test; it deletes itself.')
    const settings = page.getByRole('complementary', { name: 'Story settings' })
    await settings.getByRole('button', { name: 'Show options' }).click()
    await page.getByRole('option').first().click()
    await page.getByRole('button', { name: 'Publish', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()

    await page.goto('/me/stories?tab=published')
    const row = page.getByRole('listitem').filter({ has: page.getByRole('link', { name: title, exact: true }) })
    await row.getByRole('button', { name: 'More actions' }).click()
    await page.getByRole('menuitem', { name: 'Delete', exact: true }).click()
    await row.getByRole('button', { name: 'Delete story' }).click()
    await expect(row).toHaveCount(0)
  })

  test('a reader asks and deletes a question', async ({ page }) => {
    await signIn(page)
    const title = `Smoke test question ${Date.now()}?`
    await page.goto('/questions/ask')
    await page.getByLabel('Your question').fill(title)
    await page.getByLabel('Details').fill('Asked by the smoke test; it deletes itself.')
    const topic = page.getByRole('group', { name: 'Topic', exact: true })
    const firstTopic = topic.locator('label').filter({ has: page.locator('input[type=radio]') }).first()
    await firstTopic.click()
    await page.getByRole('button', { name: 'Post question' }).click()
    await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()
    await page.getByRole('button', { name: 'More actions' }).first().click()
    await page.getByRole('menuitem', { name: 'Delete' }).click()
    await page.getByRole('button', { name: 'Delete', exact: true }).click()
    await expect(page).toHaveURL(/\/questions$/)
  })
})
