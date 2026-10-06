// Visual-regression config — drives Chromium against the LIVE PM2 build.
// Snapshots live next to the spec file under __screenshots__/.
import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests/visual',
  fullyParallel: false,
  retries: 0,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1',
    viewport: { width: 414, height: 896 },     // phone-ish; kid surfaces are mobile-first
    deviceScaleFactor: 1,
    ignoreHTTPSErrors: true,
  },
  expect: {
    toHaveScreenshot: {
      // a few-pixel font-render wobble is fine; layout regressions still fail.
      maxDiffPixelRatio: 0.01,
      animations: 'disabled',
      caret: 'hide',
    },
  },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
})
