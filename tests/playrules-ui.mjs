// Local UI smoke test with fixture API responses; never uses real family data.
// Run after npm run build: node tests/playrules-ui.mjs
import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { mkdir } from 'node:fs/promises'
const require = createRequire(import.meta.url)
const express = require('../server/node_modules/express')
const app = express()
app.use(express.static('build'))
app.get('*', (_, res) => res.sendFile('index.html', { root: 'build' }))
const server = await new Promise(resolve => { const s = app.listen(0, '127.0.0.1', () => resolve(s)) })
let browser
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true })
  const origin = process.env.PLAYRULES_TEST_URL || `http://127.0.0.1:${server.address().port}`
  await mkdir('test-results/playrules', { recursive: true })
  for (const theme of ['minecraft', 'palace']) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    let read = false
    let inboxUnavailable = false
    let positiveTitle = 'Ich helfe anderen.'
    const child = { id: 11, name: 'Alex', theme, coins: 17, total_earned: 25, hearts: 2 }
    await context.addInitScript(() => { localStorage.setItem('kq-token', 'fixture'); localStorage.setItem('kq-mode', 'light') })
    await page.route('**/api/**', async route => {
      const path = new URL(route.request().url()).pathname
      if (!path.startsWith('/api/')) return route.continue()
      if (inboxUnavailable && (path === '/api/playrules/inbox' || path === '/api/playrules/repairs/active')) {
        await route.fulfill({ status: 404, json: { error: 'Endpoint unavailable' } })
        return
      }
      let data = {}
      if (path === '/api/auth/me') data = { isChild: true, child }
      if (path === '/api/rewards') data = { rewards: [] }
      if (path.includes('/tasks/')) data = { tasks: [] }
      if (path.includes('/stats/')) data = { periods: [] }
      if (path === '/api/playrules') data = { playrules: [
        { id: 1, title: positiveTitle, effect: 5, make_it_right: false },
        { id: 2, title: 'Ich spiele nach der vereinbarten Zeit weiter.', effect: -3, make_it_right: true, recover_amount: 2 },
      ] }
      if (path === '/api/playrules/repairs/active') data = { repair: null }
      if (path.endsWith('/read')) { read = true; data = { success: true } }
      if (path === '/api/playrules/inbox') data = { child, unread: read ? 0 : 1, events: [
        { id: 1, type: 'playrule_applied', created_at: '2026-09-26T09:00:00Z', details: { ruleTitle: 'Ich helfe anderen.', effect: 5, before: 12, after: 17, childReadAt: read ? '2026-09-26' : null } },
      ] }
      await route.fulfill({ json: data })
    })
    await page.goto(`${origin}/kid/11`)
    try { await page.getByRole('button', { name: /PlayRules, 1 ungelesene/ }).waitFor() }
    catch (error) {
      console.log('Fixture page errors:', errors)
      console.log('Fixture page text:', (await page.locator('body').innerText()).slice(0, 2000))
      await page.screenshot({ path: 'test-results/playrules/failure.png', fullPage: true })
      throw error
    }
    const nav = page.locator('nav')
    assert.equal(await nav.getByRole('button').count(), 4)
    await nav.getByRole('button', { name: theme === 'palace' ? 'Palast' : 'Karte', exact: true }).waitFor()
    await nav.getByRole('button', { name: /PlayRules/ }).click()
    await page.getByText('Ich helfe anderen.', { exact: true }).waitFor()
    assert.equal(await page.getByText('Ich spiele nach der vereinbarten Zeit weiter.', { exact: true }).count(), 0)
    await page.screenshot({ path: `test-results/playrules/${theme}-earn.png`, fullPage: true })
    await page.getByRole('button', { name: 'Münzen verlieren', exact: true }).click()
    await page.getByText('Ich spiele nach der vereinbarten Zeit weiter.', { exact: true }).waitFor()
    assert.equal(await page.getByText('Ich helfe anderen.', { exact: true }).count(), 0)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
    await page.screenshot({ path: `test-results/playrules/${theme}-rules.png`, fullPage: true })
    await page.getByRole('tab', { name: /Mein Post/ }).click()
    await page.getByText('Das hast du gut gemacht!', { exact: true }).waitFor()
    await page.screenshot({ path: `test-results/playrules/${theme}-messages.png`, fullPage: true })
    await page.getByRole('button', { name: 'Verstanden', exact: true }).click()
    await page.getByRole('button', { name: 'PlayRules', exact: true }).waitFor()
    await page.reload()
    await nav.getByRole('button', { name: 'PlayRules', exact: true }).click()
    await page.getByRole('tab', { name: 'Mein Post', exact: true }).click()
    await page.getByText('Das hast du gut gemacht!', { exact: true }).waitFor()
    assert.equal(await page.getByRole('button', { name: 'Verstanden', exact: true }).count(), 0)
    // A new rule must still arrive when optional inbox/recovery endpoints fail.
    inboxUnavailable = true
    positiveTitle = 'Ich teile meine Spielsachen.'
    await nav.getByRole('button', { name: 'Abenteuer', exact: true }).click()
    await nav.getByRole('button', { name: 'PlayRules', exact: true }).click()
    await page.getByRole('tab', { name: 'Regeln', exact: true }).click()
    await page.getByText(positiveTitle, { exact: true }).waitFor()
    await page.getByRole('button', { name: 'Erneut laden', exact: true }).waitFor()
    // Retest initial load too, without relying on previously cached rules.
    await page.reload()
    await nav.getByRole('button', { name: 'PlayRules', exact: true }).click()
    await page.getByText(positiveTitle, { exact: true }).waitFor()
    assert.deepEqual(errors, [])
    console.log(`${theme}: navigation, inbox, read state, new-rule refresh and unavailable-endpoint regression passed`)
    await context.close()
  }
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } })
  const page = await context.newPage()
  let applied = 0
  await context.addInitScript(() => localStorage.setItem('kq-token', 'parent-fixture'))
  await page.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname
    if (!path.startsWith('/api/')) return route.continue()
    let data = {}
    if (path === '/api/auth/me') data = { user: { id: 7, approved: true, family_name: 'Test' } }
    if (path === '/api/children') data = { children: [{ id: 11, name: 'Alex', coins: 2, theme: 'minecraft' }] }
    if (path === '/api/playrules') data = { playrules: [{ id: 2, title: 'Spielzeit vereinbart', effect: -3, make_it_right: false }] }
    if (path.endsWith('/apply')) { applied++; data = { newCoins: 0, totalEarned: 20 } }
    await route.fulfill({ json: data })
  })
  await page.goto(`${origin}/parent`)
  await page.locator('aside').getByRole('button', { name: 'PlayRules', exact: true }).click()
  assert.equal(await page.locator('aside').getByRole('button', { name: 'Münzen', exact: true }).count(), 0)
  await page.getByRole('button', { name: 'Anwenden', exact: true }).click()
  await page.getByRole('button', { name: 'Auf Alex anwenden', exact: true }).click()
  assert.equal(applied, 0)
  await page.getByRole('button', { name: 'Regel jetzt anwenden', exact: true }).click()
  await page.getByRole('status').waitFor()
  assert.equal(applied, 1)
  await page.screenshot({ path: 'test-results/playrules/parent.png', fullPage: true })
  console.log('parent: manual adjustments removed; explicit rule confirmation passed')
  await context.close()
} finally {
  await browser?.close()
  await new Promise(resolve => server.close(resolve))
}
