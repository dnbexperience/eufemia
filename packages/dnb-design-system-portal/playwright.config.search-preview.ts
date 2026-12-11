import { defineConfig } from '@playwright/test'
import { searchIndexDigest } from 'eufemia-portal-search/config'

const baseURL = process.env.PORTAL_SEARCH_PREVIEW_URL
const digest = process.env.PORTAL_SEARCH_PREVIEW_DIGEST
if (!baseURL || !digest || !searchIndexDigest.test(digest)) {
  throw new Error(
    'Set PORTAL_SEARCH_PREVIEW_URL and PORTAL_SEARCH_PREVIEW_DIGEST'
  )
}

export default defineConfig({
  testDir: './src/e2e',
  testMatch: '**/portalSearchPreview.spec.ts',
  outputDir: './test-results/search-preview',
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
})
