import { readFileSync } from 'node:fs'
import { expect, test, type APIRequestContext, type Page } from '@playwright/test'

const staff = { email: process.env.E2E_ADMIN_EMAIL, password: process.env.E2E_ADMIN_PASSWORD }
const member = { email: process.env.E2E_EMAIL, password: process.env.E2E_PASSWORD }
const other = { email: process.env.E2E_OTHER_EMAIL, password: process.env.E2E_OTHER_PASSWORD }

const run = Date.now()
const fixtures = [
  { name: 'মরিচ', alias: 'morich', english: 'chilli', kind: 'PLANT', group: 'VEGETABLE' },
  { name: 'গোলাপি পেয়ারা', alias: 'peyara', english: 'guava', kind: 'PLANT', group: 'FRUIT' },
  { name: 'গাঁদা ফুল', alias: 'gada', english: 'marigold', kind: 'PLANT', group: 'FLOWER' },
  { name: 'বারান্দার জায়গা', alias: 'baranda', english: 'balcony', kind: 'SETUP', group: 'SUNLIGHT_SPACE' },
  { name: 'পাতা হলুদ', alias: 'holud', english: 'yellowing', kind: 'PROBLEM', group: 'LEAVES' },
].map((item) => ({ ...item, slug: `fixture-${item.english}-${run}`, title: `${item.name} · পরীক্ষা ${run}` }))

const firstStep = 'প্রথম পরীক্ষার ধাপ'
const secondStep = 'দ্বিতীয় পরীক্ষার ধাপ'
const notice = 'Saved in this browser. Sign in to sync across devices.'

async function token(request: APIRequestContext, account: { email?: string; password?: string }, admin = false) {
  let headers: Record<string, string> | undefined
  if (!admin) {
    const csrf = await request.get('/api/auth/csrf')
    expect(csrf.ok()).toBeTruthy()
    const { headerName, token } = (await csrf.json()).payload
    headers = { [headerName]: token }
  }
  const response = await request.post(admin ? '/api/admin/sign-in' : '/api/auth/sign-in', {
    headers,
    data: { identifier: account.email, password: account.password },
  })
  expect(response.ok()).toBeTruthy()
  return (await response.json()).payload.accessToken as string
}

async function seed(request: APIRequestContext, fixture: typeof fixtures[number], accessToken: string) {
  const headers = { Authorization: `Bearer ${accessToken}` }
  const response = await request.post('/api/admin/grow-guides', { headers, data: {
    slug: fixture.slug,
    draft: {
      fields: {
        title: fixture.title, summary: 'উন্নয়ন পরীক্ষার নমুনা। ব্যবহারিক নির্দেশিকা নয়।', language: 'BN',
        kind: fixture.kind, group: fixture.group, aliases: [fixture.alias, fixture.english, fixture.name],
        setups: ['BALCONY'], materials: [], care: [], links: [], sources: [],
      },
      steps: [{ title: firstStep, body: 'পরীক্ষার প্রথম ধাপ।' }, { title: secondStep, body: 'পরীক্ষার দ্বিতীয় ধাপ।' }],
    },
  } })
  expect(response.ok()).toBeTruthy()
  const { id, draftVersion } = (await response.json()).payload
  expect((await request.get(`/api/grow-guides/${fixture.slug}`)).status()).toBe(404)
  expect((await request.post(`/api/admin/grow-guides/${id}/publish`, { headers, data: { draftVersion } })).ok()).toBeTruthy()
  return id as number
}

async function signIn(page: Page, account: { email?: string; password?: string }) {
  await page.getByLabel('E-mail', { exact: true }).fill(account.email!)
  await page.getByLabel('Password', { exact: true }).fill(account.password!)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page.getByRole('button', { name: /Account/ })).toBeVisible()
}

test.describe('Grow Guides Phase 1 on a disposable database', () => {
  test.use({ viewport: { width: 360, height: 800 } })
  test.skip(!staff.email || !staff.password, 'Set a disposable staff editor with GROW_GUIDES_EDIT')

  test.beforeAll(async ({ request }) => {
    const accessToken = await token(request, staff, true)
    for (const fixture of fixtures) await seed(request, fixture, accessToken)
  })

  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('agrotrends.lang', 'en'))
  })

  test('asks from an older guest plan and restores its own draft after verification', async ({ page, request }) => {
    const mailLog = process.env.E2E_MAIL_LOG
    test.skip(!mailLog, 'Set E2E_MAIL_LOG to verify a disposable reader')
    const fixture = { ...fixtures[0], slug: `question-source-${run}`, title: `টবে টমেটো · ${run}` }
    const accessToken = await token(request, staff, true)
    const headers = { Authorization: `Bearer ${accessToken}` }
    const id = await seed(request, fixture, accessToken)
    const latest = async () => (await (await request.get(`/api/grow-guides/${fixture.slug}`)).json()).payload
    const original = await latest()
    const stepId = original.steps[0].id as number
    const guideUrl = `/guides/${fixture.slug}`
    const askUrl = `/questions/ask?guide=${fixture.slug}&step=${stepId}`

    await page.goto(guideUrl)
    await page.getByRole('button', { name: 'Use this guide' }).click()
    await page.getByRole('checkbox', { name: firstStep }).click()
    await expect(page.getByRole('checkbox', { name: firstStep })).toBeChecked()
    const planUrl = new URL(page.url()).pathname
    const edited = await request.put(`/api/admin/grow-guides/${id}/draft`, {
      headers, data: { fields: original.content, steps: [{ title: 'নতুন ধাপ', body: 'নতুন নির্দেশনা।' }] },
    })
    expect(edited.ok()).toBeTruthy()
    expect((await request.post(`/api/admin/grow-guides/${id}/publish`, {
      headers, data: { draftVersion: (await edited.json()).payload.draftVersion },
    })).ok()).toBeTruthy()

    const account = { email: `guided-question-${run}@example.com`, password: 'Paddy2026!' }
    expect((await request.post('/api/auth/sign-up', { data: { ...account, name: 'Guide Reader' } })).ok()).toBeTruthy()
    await page.reload()
    await expect(page.getByRole('checkbox', { name: firstStep })).toBeChecked()
    const step = page.locator(`#guide-step-${stepId}`)
    await step.locator('summary').click()
    await step.getByRole('link', { name: 'Ask the community' }).click()
    await expect(page).toHaveURL(/\/sign-in\?next=/)
    await signIn(page, account)
    expect(new URL(page.url()).pathname + new URL(page.url()).search).toBe(askUrl)
    await expect(page.getByRole('link', { name: new RegExp(firstStep) })).toHaveAttribute('href', `${guideUrl}?stepId=${stepId}#guide-step-${stepId}`)
    await expect(page.getByLabel('Your question')).toHaveValue(new RegExp(firstStep))
    await expect(page.getByLabel('Details')).toContainText(firstStep)

    const title = `টবে বসানোর পর পাতা ঝুলছে ${run}`
    const details = 'গতকাল টবে বসিয়েছি। সকালে নিচের দুটো পাতা ঝুলে ছিল।'
    await page.getByLabel('Your question').fill(title)
    await page.getByLabel('Details').fill(details)
    await page.goto('/questions/ask')
    await page.getByLabel('Your question').fill('Ordinary local draft')
    await page.goto(askUrl)
    await expect(page.getByLabel('Your question')).toHaveValue(title)
    await expect(page.getByLabel('Details')).toHaveText(details)
    await page.getByRole('group', { name: 'Topic', exact: true }).locator('label').first().click()
    await page.getByRole('button', { name: 'Post question' }).click()
    await expect(page.getByRole('dialog', { name: 'Confirm your e-mail first' })).toBeVisible()

    const verificationToken = () => readFileSync(mailLog!, 'utf8').split('\n').reverse()
      .find((line) => line.includes(`e-mail confirmation for ${account.email}`))?.match(/token=([\w-]+)/)?.[1]
    await expect.poll(() => Boolean(verificationToken())).toBeTruthy()
    const verification = await page.context().newPage()
    await verification.goto(`/verify-email?token=${verificationToken()}`)
    await verification.getByRole('link', { name: 'Return to your question' }).click()
    await expect(verification.getByLabel('Your question')).toHaveValue(title)
    await expect(verification.getByLabel('Details')).toHaveText(details)
    await verification.locator('input[type=file]').setInputFiles({
      name: 'tomato.webp', mimeType: 'image/webp', buffer: readFileSync('public/guide-media/winter-tomato/pot.webp'),
    })
    await expect(verification.getByRole('button', { name: 'Remove photo 1' })).toBeVisible()
    const posting = verification.waitForRequest((call) => call.method() === 'POST' && new URL(call.url()).pathname.endsWith('/questions/create'))
    await verification.getByRole('button', { name: 'Post question' }).click()
    const submitted = (await posting).postDataJSON()
    expect(submitted.guideStepId).toBe(stepId)
    expect(submitted.imageUrls).toHaveLength(1)
    expect(Object.keys(submitted).sort()).toEqual(['categoryId', 'content', 'guideStepId', 'imageUrls', 'title'])
    await expect(verification.getByRole('heading', { name: title, exact: true })).toBeVisible()
    const threadUrl = new URL(verification.url()).pathname
    expect(threadUrl).toMatch(/^\/questions\/\d+$/)

    const link = verification.getByRole('link', { name: new RegExp(firstStep) })
    await expect(link).toHaveAttribute('href', `${guideUrl}?stepId=${stepId}#guide-step-${stepId}`)
    await link.click()
    await expect(verification.getByText('পরীক্ষার প্রথম ধাপ।')).toBeVisible()
    expect((await request.post(`/api/admin/grow-guides/${id}/revisions/${original.revisionId}/withdraw`, { headers })).ok()).toBeTruthy()
    await verification.goto(threadUrl)
    await expect(verification.getByRole('link', { name: new RegExp(firstStep) })).toHaveAttribute('href', guideUrl)
    await verification.goto('/questions/ask')
    await expect(verification.getByLabel('Your question')).toHaveValue('Ordinary local draft')
    await page.goto(planUrl)
    await expect(page.getByText('This guide revision is no longer available.')).toBeVisible()
  })

  test('browses all three entry points and finds a Bangla guide with English and Banglish aliases', async ({ page, browser, baseURL }) => {
    const fresh = await browser.newContext({ baseURL, viewport: { width: 360, height: 800 } })
    try {
      const phone = await fresh.newPage()
      await phone.goto(`/guides/${fixtures[0].slug}`)
      await expect(phone).toHaveTitle(`${fixtures[0].title} – AgroTrends`)
      await expect(phone.getByRole('heading', { name: fixtures[0].title })).toBeVisible()
    } finally {
      await fresh.close()
    }

    await page.goto('/')
    const main = page.getByRole('main')
    await main.getByRole('link', { name: 'Grow guides', exact: true }).click()
    for (const [entry, fixture] of [
      ['Grow a plant', fixtures[0]], ['Set up my space', fixtures[3]], ['Fix a problem', fixtures[4]],
    ] as const) {
      await main.getByRole('button', { name: entry, exact: true }).click()
      await expect(main.getByRole('link', { name: new RegExp(fixture.title) })).toBeVisible()
    }
    await main.getByRole('button', { name: 'Grow a plant', exact: true }).click()
    for (const term of ['chilli', 'morich', 'মরিচ']) {
      await main.getByRole('searchbox', { name: 'Search grow guides' }).fill(term)
      await main.getByRole('button', { name: 'Search', exact: true }).click()
      await expect(main.getByRole('link', { name: new RegExp(fixtures[0].title) })).toBeVisible()
    }
    await main.getByRole('link', { name: new RegExp(fixtures[0].title) }).click()
    await expect(page).toHaveTitle(`${fixtures[0].title} – AgroTrends`)
    await expect(main.locator('h1').locator('..')).toHaveAttribute('lang', 'bn')
    expect((await page.request.get('/api/me/plans')).status()).toBe(401)
  })

  test('checks and resumes a guest checklist after reload, and reports a failed storage write', async ({ page }) => {
    const main = page.getByRole('main')
    await page.goto(`/guides/${fixtures[1].slug}`)
    await main.getByRole('button', { name: 'Use this guide' }).click()
    await expect(page).toHaveURL(/\/me\/plans\/local-[a-f0-9-]+$/)
    await expect(main.getByText(notice, { exact: true })).toBeVisible()
    await main.getByRole('checkbox', { name: firstStep }).click()
    await page.reload()
    await expect(main.getByRole('checkbox', { name: firstStep })).toBeChecked()
    await expect(main.getByRole('link', { name: new RegExp(`Next step.*${secondStep}`) })).toBeVisible()
    await main.getByRole('checkbox', { name: firstStep }).click()
    await expect(main.getByRole('checkbox', { name: firstStep })).not.toBeChecked()

    await page.addInitScript(() => {
      const save = Storage.prototype.setItem
      Storage.prototype.setItem = function (key, value) {
        if (key.startsWith('agrotrends.guest-plan.')) throw new DOMException('Storage full', 'QuotaExceededError')
        save.call(this, key, value)
      }
    })
    await page.goto(`/guides/${fixtures[2].slug}`)
    await main.getByRole('button', { name: 'Use this guide' }).click()
    await expect(main.getByRole('alert')).toContainText('This browser could not save your checklist.')
    await expect(main.getByText(notice, { exact: true })).toHaveCount(0)
  })

  test('offers account import, preserves a declined or failed import, and keeps accounts separate', async ({ page, request }) => {
    test.skip(!member.email || !member.password || !other.email || !other.password, 'Set two confirmed disposable reader accounts')
    const main = page.getByRole('main')
    await page.goto(`/guides/${fixtures[2].slug}`)
    await main.getByRole('button', { name: 'Use this guide' }).click()
    await main.getByRole('checkbox', { name: firstStep }).click()
    const localUrl = page.url()
    await main.getByRole('link', { name: 'Sign in', exact: true }).click()
    await signIn(page, member)
    await expect(page).toHaveURL(localUrl)
    await main.getByRole('button', { name: 'Keep in this browser' }).click()
    await expect(main.getByRole('checkbox', { name: firstStep })).toBeChecked()
    await page.reload()
    await expect(main.getByRole('button', { name: 'Add to My plans' })).toBeVisible()

    const importPath = '**/api/me/plans/import'
    await page.route(importPath, async (route) => {
      // Simulate losing the acknowledgement after the server commits the import.
      expect((await route.fetch()).ok()).toBeTruthy()
      await route.fulfill({
        status: 503, json: { success: false, message: 'Fixture import failed.', payload: null },
      })
    })
    await main.getByRole('button', { name: 'Add to My plans' }).click()
    await expect(main.getByRole('alert')).toHaveText('Fixture import failed.')
    await expect(main.getByRole('checkbox', { name: firstStep })).toBeChecked()
    await page.unroute(importPath)
    await main.getByRole('button', { name: 'Add to My plans' }).click()
    await expect(page).toHaveURL(/\/me\/plans\/\d+$/)
    await expect(main.getByRole('checkbox', { name: firstStep })).toBeChecked()

    const accountPath = new URL(page.url()).pathname.replace('/me/plans/', '/api/me/plans/')
    const authorization = { Authorization: `Bearer ${await token(request, other)}` }
    expect((await request.get(accountPath, { headers: authorization })).status()).toBe(404)
    expect((await request.get('/api/admin/grow-guides', { headers: authorization })).status()).toBe(403)
    const publicGuide = (await (await request.get(`/api/grow-guides/${fixtures[2].slug}`)).json()).payload
    const otherPlan = await request.post('/api/me/plans', { headers: authorization,
      data: { slug: fixtures[2].slug, version: publicGuide.version, requestKey: crypto.randomUUID() } })
    expect(otherPlan.ok()).toBeTruthy()
    expect((await otherPlan.json()).payload.completedSteps).toEqual([])
    await page.goto(localUrl)
    await expect(main.getByRole('alert')).toContainText('This plan could not be found.')
  })

  test('a guest resumes pinned steps after V2 and loses access after unpublishing', async ({ page, request }) => {
    const fixture = fixtures[3]
    const url = `/guides/${fixture.slug}`
    await page.goto(url)
    await page.getByRole('button', { name: 'Use this guide' }).click()
    await page.getByRole('checkbox', { name: firstStep }).click()
    const original = (await (await request.get(`/api/grow-guides/${fixture.slug}`)).json()).payload
    const staffUrl = `/api/admin/grow-guides/${original.guide.id}`
    const headers = { Authorization: `Bearer ${await token(request, staff, true)}` }
    const response = await request.put(`${staffUrl}/draft`, { headers, data: {
      fields: original.content,
      steps: [{ title: 'সংস্করণ দুই', body: 'পরীক্ষার দ্বিতীয় সংস্করণ।' }],
    } })
    expect(response.ok()).toBeTruthy()
    const { draftVersion } = (await response.json()).payload
    expect((await request.post(`${staffUrl}/publish`, { headers, data: { draftVersion } })).ok()).toBeTruthy()
    await page.reload()
    await expect(page.getByRole('checkbox', { name: firstStep })).toBeChecked()
    await expect(page.getByRole('checkbox', { name: 'সংস্করণ দুই' })).toHaveCount(0)
    expect((await request.post(`${staffUrl}/unpublish`, { headers })).ok()).toBeTruthy()
    await page.reload()
    await expect(page.getByRole('alert')).toHaveText('This guide revision is no longer available.')
    await expect(page.getByRole('checkbox')).toHaveCount(0)
    expect((await request.get(`/api/grow-guides/${fixture.slug}`)).status()).toBe(404)
  })

  test('a staff editor creates, edits, publishes and deletes a guide', async ({ page, browser, baseURL }) => {
    await page.goto('/admin/grow-guides')
    await page.getByLabel('Admin e-mail or phone', { exact: true }).fill(staff.email!)
    await page.getByLabel('Password', { exact: true }).fill(staff.password!)
    await page.getByRole('button', { name: 'Sign in as admin' }).click()
    await page.getByRole('link', { name: 'New guide' }).click()
    const slug = `fixture-tomato-${run}`
    const title = `টমেটো · পরীক্ষা ${run}`
    const main = page.getByRole('main')
    await main.getByLabel('Public slug').fill(slug)
    await main.getByLabel('Guide title').fill(title)
    await main.getByLabel('Short summary').fill('উন্নয়ন পরীক্ষার নমুনা।')
    await main.getByLabel('Name aliases, one per line').fill(`tomato-${run}`)
    await main.getByLabel('Step title').fill('টমেটোর পরীক্ষার ধাপ')
    await main.getByLabel('Step instructions').fill('সম্পাদকের পরীক্ষার ধাপ।')
    await main.getByRole('button', { name: 'Save draft' }).click()
    await expect(page).toHaveURL(/\/admin\/grow-guides\/\d+$/)
    expect((await page.request.get(`/api/grow-guides/${slug}`)).status()).toBe(404)
    await main.getByLabel('Short summary').fill('হালনাগাদ পরীক্ষার নমুনা।')
    const saved = page.waitForResponse((response) =>
      response.request().method() === 'PUT' && response.url().endsWith('/draft'))
    await main.getByRole('button', { name: 'Save draft' }).click()
    const draftResponse = await saved
    expect(draftResponse.ok()).toBeTruthy()
    expect(draftResponse.request().postDataJSON()).toMatchObject({ draftVersion: 1 })
    await main.getByRole('button', { name: 'Preview draft' }).click()
    await expect(main.getByRole('heading', { name: title })).toBeVisible()
    await main.getByRole('button', { name: 'Publish guide' }).click()
    await expect(main.getByRole('link', { name: 'Open public guide' })).toBeVisible()

    await main.getByRole('button', { name: 'Edit published guide' }).click()
    await expect(main.getByLabel('Guide title')).toHaveValue(title)
    const updatedSummary = 'প্রকাশের পর নির্দেশিকাটি সম্পাদনা করা হয়েছে।'
    await main.getByLabel('Short summary').fill(updatedSummary)
    await main.getByRole('button', { name: 'Save draft' }).click()
    await expect(main.getByRole('button', { name: 'Edit published guide' })).toHaveCount(0)
    await main.getByRole('button', { name: 'Preview draft' }).click()
    await main.getByRole('button', { name: 'Publish guide' }).click()
    await expect.poll(async () => {
      const response = await page.request.get(`/api/grow-guides/${slug}`)
      return (await response.json()).payload.content.summary
    }).toBe(updatedSummary)

    const guest = await browser.newContext({ baseURL, viewport: { width: 360, height: 800 } })
    try {
      await guest.addInitScript(() => localStorage.setItem('agrotrends.lang', 'en'))
      const phone = await guest.newPage()
      await phone.goto(`/guides?q=tomato-${run}`)
      await phone.getByRole('link', { name: new RegExp(title) }).click()
      await phone.getByRole('button', { name: 'Use this guide' }).click()
      await phone.getByRole('checkbox', { name: 'টমেটোর পরীক্ষার ধাপ' }).click()
      await expect(phone.getByRole('progressbar')).toHaveAttribute('value', '1')
      await phone.goto(`/guides/${fixtures[0].slug}`)
      await phone.getByRole('button', { name: 'Use this guide' }).click()
      await expect(phone.getByRole('checkbox', { name: firstStep })).not.toBeChecked()
    } finally {
      await guest.close()
    }

    await main.getByRole('button', { name: 'Delete guide' }).click()
    const dialog = page.getByRole('alertdialog', { name: 'Delete this guide?' })
    await dialog.getByRole('button', { name: 'Cancel' }).click()
    expect((await page.request.get(`/api/grow-guides/${slug}`)).ok()).toBeTruthy()
    await main.getByRole('button', { name: 'Delete guide' }).click()
    await dialog.getByRole('button', { name: 'Delete guide' }).click()
    await expect(page).toHaveURL(/\/admin\/grow-guides$/)
    expect((await page.request.get(`/api/grow-guides/${slug}`)).status()).toBe(404)
    await expect(page.getByRole('link', { name: new RegExp(title) })).toHaveCount(0)
  })
})
