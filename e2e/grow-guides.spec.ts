import { expect, test } from '@playwright/test'

const email = process.env.E2E_EMAIL
const password = process.env.E2E_PASSWORD
const guides = [
  { title: 'Chilli', slug: 'chilli', firstStep: 'Start with a strong seedling', count: 4 },
  { title: 'Marigold', slug: 'marigold', firstStep: 'Sow seeds in a small tray', count: 3 },
  { title: 'Pink guava', slug: 'pink-guava', firstStep: 'Choose a healthy sapling', count: 5 },
]

test.use({ viewport: { width: 360, height: 800 } })

test('a visitor can browse the catalog and open all three guides on a phone', async ({ page }) => {
  await page.goto('/questions')
  await page.getByRole('button', { name: 'Menu', exact: true }).click()
  await page.getByRole('link', { name: 'Grow guides', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Grow guides' })).toBeVisible()

  const main = page.getByRole('main')
  await main.getByRole('button', { name: 'Flowers', exact: true }).click()
  await expect(main.getByRole('link', { name: /Marigold/ })).toBeVisible()
  await expect(main.getByRole('link', { name: /Pink guava/ })).toHaveCount(0)
  await main.getByRole('button', { name: 'All plants' }).click()

  for (const guide of guides) {
    await main.getByRole('link', { name: new RegExp(guide.title) }).click()
    await expect(page).toHaveURL(new RegExp(`/guides/${guide.slug}$`))
    await expect(main.getByRole('heading', { level: 1, name: guide.title })).toBeVisible()
    await expect(main.getByRole('heading', { name: 'Growing conditions' })).toBeVisible()
    await expect(main.locator('details')).toHaveCount(guide.count)
    await expect(main.getByRole('link', { name: 'Sign in to save' })).toBeVisible()
    await main.getByRole('link', { name: 'Grow guides', exact: true }).click()
  }

  const privateResponse = await page.request.get('/api/me/plans')
  expect(privateResponse.status()).toBe(401)
})

test('a member saves all three guides and keeps their progress independent', async ({ page }) => {
  test.skip(!email || !password, 'Set E2E_EMAIL and E2E_PASSWORD for a confirmed local test account')
  await page.goto('/sign-in')
  await page.getByLabel('E-mail or phone number', { exact: true }).fill(email!)
  await page.getByLabel('Password', { exact: true }).fill(password!)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByRole('button', { name: /Account/ })).toBeVisible()

  const run = Date.now()
  const saved = new Map<string, string>()
  const main = page.getByRole('main')
  for (const guide of guides) {
    await page.goto(`/guides/${guide.slug}`)
    await main.getByRole('textbox', { name: 'Plan name (optional)' }).fill(`Test ${guide.title} ${run}`)
    await main.getByRole('button', { name: 'Save plan', exact: true }).click()
    await expect(page).toHaveURL(/\/me\/plans\/\d+$/)
    saved.set(guide.slug, page.url())
    await expect(main.getByRole('progressbar')).toHaveAttribute('value', '0')
    const first = main.getByRole('checkbox', { name: guide.firstStep })
    await first.click()
    await expect(main.getByRole('progressbar')).toHaveAttribute('value', '1')
    await page.reload()
    await expect(first).toBeChecked()
    await expect(main.getByRole('progressbar')).toHaveAttribute('value', '1')
  }

  await page.goto(saved.get('chilli')!)
  await main.getByRole('checkbox', { name: guides[0].firstStep }).click()
  await expect(main.getByRole('progressbar')).toHaveAttribute('value', '0')

  await main.getByRole('link', { name: 'My plans', exact: true }).click()
  for (const guide of guides) {
    const plan = main.getByRole('link', { name: new RegExp(`Test ${guide.title} ${run}`) })
    await expect(plan).toBeVisible()
    await expect(plan.getByRole('progressbar')).toHaveAttribute('value', guide.slug === 'chilli' ? '0' : '1')
  }
})
