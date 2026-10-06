// VR baselines for every surface across themes/directions.
// Run baselines:   npx playwright test --update-snapshots
// Run diffs:       npx playwright test
//
// Auth strategy: real /login to get a token (no state mutation), then mock
// /api/auth/me to flip `pinSet:true` and /api/auth/verify-pin to {valid:true}
// — so the PIN gate unlocks on any 4 digits WITHOUT touching the live PIN.

import { test, expect } from '@playwright/test'

const ADMIN = { email: 'hattonarbeit@gmail.com', password: 'Adnan@2015' }

async function loginAndMockPin(page, { user }) {
  await page.route('**/api/auth/me', route => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({ user: { ...user, pinSet: true } }),
  }))
  await page.route('**/api/auth/verify-pin', route => route.fulfill({
    status: 200, contentType: 'application/json', body: JSON.stringify({ valid: true }),
  }))
  // Real login via the API (no UI navigation — avoids the segmented control mocks)
  const resp = await page.request.post('/api/auth/login', { data: ADMIN })
  const { token } = await resp.json()
  // Set the token so the SPA's AuthContext considers us logged in
  await page.goto('/login')
  await page.evaluate(t => localStorage.setItem('kq-token', t), token)
}

async function setRTL(page) {
  await page.evaluate(() => {
    document.documentElement.dir = 'rtl'
    document.documentElement.lang = 'ar'
  })
}

async function waitForFonts(page) {
  // Without this, the very first snapshot can capture fallback fonts mid-swap.
  await page.evaluate(() => document.fonts && document.fonts.ready)
  await page.waitForTimeout(200)
}

/* =========================================================================
   Public surfaces (no auth)
   ========================================================================= */

test('preview gallery (LTR)', async ({ page }) => {
  await page.goto('/__preview')
  await waitForFonts(page)
  await expect(page).toHaveScreenshot('preview-ltr.png', { fullPage: true })
})

test('preview gallery (RTL)', async ({ page }) => {
  await page.goto('/__preview')
  await setRTL(page)
  await waitForFonts(page)
  await expect(page).toHaveScreenshot('preview-rtl.png', { fullPage: true })
})

test('login (LTR)', async ({ page }) => {
  await page.goto('/login')
  await waitForFonts(page)
  await expect(page).toHaveScreenshot('login-ltr.png', { fullPage: true })
})

test('login (RTL)', async ({ page }) => {
  await page.goto('/login')
  await setRTL(page)
  await waitForFonts(page)
  await expect(page).toHaveScreenshot('login-rtl.png', { fullPage: true })
})

/* =========================================================================
   Authed surfaces — real token + mocked PIN gate
   ========================================================================= */

const USER = { id: 1, email: ADMIN.email, family_name: 'Asani', approved: true, is_admin: true }

test('home picker', async ({ page }) => {
  await loginAndMockPin(page, { user: USER })
  await page.goto('/')
  await waitForFonts(page)
  await expect(page).toHaveScreenshot('home-ltr.png', { fullPage: true })
})

test('explorer (quests tab)', async ({ page }) => {
  await loginAndMockPin(page, { user: USER })
  await page.goto('/quest')
  await waitForFonts(page)
  await expect(page).toHaveScreenshot('explorer-quests.png', { fullPage: true })
})

test('princess (duties tab)', async ({ page }) => {
  await loginAndMockPin(page, { user: USER })
  await page.goto('/palace')
  await waitForFonts(page)
  await expect(page).toHaveScreenshot('princess-duties.png', { fullPage: true })
})

/* =========================================================================
   Parent dashboard — desktop viewport, PIN bypassed via mock
   ========================================================================= */

test.describe('parent dashboard', () => {
  test.use({ viewport: { width: 1280, height: 900 } })

  // tab id → visible label (en) for selecting via accessible name
  const TAB_LABEL = {
    home: 'Home', approvals: 'Approvals', duties: 'Duties', rewards: 'Rewards',
    redeemed: 'Purchased', coins: 'Coins', log: 'Activity', kids: 'Kids',
  }
  for (const tab of Object.keys(TAB_LABEL)) {
    test(`parent — ${tab}`, async ({ page }) => {
      await loginAndMockPin(page, { user: USER })
      await page.goto('/parent')
      // Unlock the PIN gate (any 4 digits — verify-pin is mocked to valid:true)
      for (const d of ['1', '2', '3', '4']) {
        await page.getByRole('button', { name: d, exact: true }).click()
      }
      // Wait for the dashboard's overview cards (means we're past the gate + skeleton)
      await page.waitForSelector('aside', { state: 'visible', timeout: 8000 })
      // Switch tab (default landing = home)
      if (tab !== 'home') {
        await page.getByRole('button', { name: TAB_LABEL[tab], exact: true }).first().click()
      }
      await waitForFonts(page)
      await page.waitForTimeout(300)
      await expect(page).toHaveScreenshot(`parent-${tab}.png`, { fullPage: true })
    })
  }
})
