import { defineConfig } from '@playwright/test'
import { isCI } from 'repo-utils'

export default defineConfig({
  timeout: 30000,
  globalTimeout: 600000,
  reporter: [
    ['list'],
    ['json', { outputFile: 'test-results/e2e-results.json' }],
  ],
  testDir: './src/',
  testMatch: '*.e2e.spec.ts',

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
      // Only Chromium paints the chat dots in the Canvas color in forced
      // colors mode, so Firefox cannot catch it there
      name: 'chromium-dots-indicator',
      testMatch: [
        'MessageIndicator.e2e.spec.ts',
        'SubmitIndicator.e2e.spec.ts',
      ],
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
