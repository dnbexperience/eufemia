import { defineConfig } from '@playwright/test'
import { isCI } from 'repo-utils'

// CI splits the portal tests into parallel jobs, e.g. E2E_SHARD=2/3
const shardEnv = process.env.E2E_SHARD
const shardMatch = shardEnv?.match(/^(\d+)\/(\d+)$/)

if (shardEnv !== undefined && !shardMatch) {
  throw new Error(`E2E_SHARD must look like "2/3", but got "${shardEnv}"`)
}

export default defineConfig({
  timeout: 30_000,
  globalTimeout: 30 * 60_000,
  retries: 3,
  shard: shardMatch
    ? { current: Number(shardMatch[1]), total: Number(shardMatch[2]) }
    : null,
  reporter: [
    ['list'],
    ['json', { outputFile: 'test-results/e2e-results.json' }],
  ],
  testDir: './src/e2e',
  testIgnore: '**/portalSearchPreview.spec.ts',
  projects: [
    { name: 'firefox' },
    {
      name: 'chromium-reveal',
      testMatch: '**/sidebarMenuToggle.spec.ts',
      grep: /swipes the inline|supports touch dragging/,
      use: { browserName: 'chromium' },
    },
    {
      name: 'chromium-search',
      testMatch: '**/portalSearch.spec.ts',
      use: { browserName: 'chromium' },
    },
    {
      name: 'chromium-routes',
      testMatch: '**/deferredRoutes.spec.ts',
      use: { browserName: 'chromium' },
    },
    {
      name: 'chromium-hash-refresh',
      testMatch: '**/pageScrollRefresh.spec.ts',
      grep: /linked Slider section/,
      use: { browserName: 'chromium' },
    },
    {
      name: 'chromium-hybrid-touch',
      testMatch: '**/portalHeaderTools.spec.ts',
      grep: /both touch and a mouse/,
      use: { browserName: 'chromium' },
    },
  ],

  use: {
    // Base URL to use in actions like `await page.goto('/')`.
    // E2E_PORT is set when running test:e2e:portal (starts server on 8002).
    baseURL:
      process.env.E2E_PORT === '8002' || isCI
        ? 'http://localhost:8002'
        : 'http://localhost:8000',

    // Name of the browser that runs tests. For example `chromium`, `firefox`, `webkit`.
    browserName: 'firefox',

    // Populates context with given storage state.
    // storageState: 'state.json',
  },
})
