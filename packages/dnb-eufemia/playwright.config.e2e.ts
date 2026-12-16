import { defineConfig } from '@playwright/test'
import { isCI } from 'repo-utils'

export default defineConfig({
  timeout: 30000,
  globalTimeout: 900_000,
  reporter: [
    ['list'],
    ['json', { outputFile: 'test-results/e2e-results.json' }],
  ],
  testDir: './src/',
  testMatch: '*.e2e.spec.ts',

  // One stuck test on a slow CI runner shouldn't fail the whole suite
  retries: isCI ? 1 : 0,

  use: {
    // Base URL to use in actions like `await page.goto('/')`.
    baseURL:
      process.env.PLAYWRIGHT_BASE_URL ||
      (isCI ? 'http://localhost:8001' : 'http://localhost:8000'),
  },

  projects: [
    {
      name: 'firefox',
      testIgnore: [
        'OpenOnFind.e2e.spec.ts',
        'useOutsideClick.e2e.spec.ts',
      ],
      use: { browserName: 'firefox' },
    },
    {
      name: 'chromium-search',
      testMatch: 'Search.e2e.spec.ts',
      use: { browserName: 'chromium' },
    },
    {
      name: 'chromium-fonts',
      testMatch: [
        '**/style/__tests__/Fonts.e2e.spec.ts',
        '**/style/__tests__/FontMetrics.e2e.spec.ts',
      ],
      use: { browserName: 'chromium' },
    },
    {
      name: 'chromium-animated-digits',
      testMatch: '*AnimatedDigits.e2e.spec.ts',
      use: { browserName: 'chromium' },
    },
    {
      // Engines lay out and hit-test the text strut of the quirks styles differently
      name: 'chromium-quirks',
      testMatch: '**/style/__tests__/Quirks.e2e.spec.ts',
      use: { browserName: 'chromium' },
    },
    {
      name: 'webkit-quirks',
      testMatch: '**/style/__tests__/Quirks.e2e.spec.ts',
      use: { browserName: 'webkit' },
    },
    {
      name: 'webkit-animated-digits',
      testMatch: '*AnimatedDigits.e2e.spec.ts',
      use: { browserName: 'webkit' },
    },
    {
      name: 'webkit-fonts',
      testMatch: [
        '**/style/__tests__/Fonts.e2e.spec.ts',
        '**/style/__tests__/FontMetrics.e2e.spec.ts',
      ],
      use: { browserName: 'webkit' },
    },
    {
      name: 'chromium-document-styles',
      testMatch: 'DocumentStyles.e2e.spec.ts',
      use: { browserName: 'chromium' },
    },
    {
      name: 'chromium-portal-print',
      testMatch: 'PortalPrint.e2e.spec.ts',
      use: { browserName: 'chromium' },
    },
    {
      name: 'chromium-open-on-find',
      testMatch: 'OpenOnFind.e2e.spec.ts',
      use: { browserName: 'chromium' },
    },
    {
      name: 'chromium-table-sticky',
      testMatch: [
        'TableStickyHeader.e2e.spec.ts',
        'TableStickyColumn.e2e.spec.ts',
      ],
      use: { browserName: 'chromium' },
    },
    {
      name: 'webkit-table-sticky',
      testMatch: [
        'TableStickyHeader.e2e.spec.ts',
        'TableStickyColumn.e2e.spec.ts',
      ],
      use: { browserName: 'webkit' },
    },
    {
      name: 'chromium-multi-selection',
      testMatch: 'MultiSelection.e2e.spec.ts',
      use: { browserName: 'chromium' },
    },
    {
      name: 'chromium-outside-click',
      testMatch: 'useOutsideClick.e2e.spec.ts',
      use: {
        browserName: 'chromium',
        // Show scrollbars, so a press on one can be tested
        launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] },
      },
    },
  ],
})
