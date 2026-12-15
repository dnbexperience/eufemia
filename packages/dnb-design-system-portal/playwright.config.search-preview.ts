import { defineConfig } from '@playwright/test'
import { searchPreviewIndex } from 'eufemia-portal-search/config'

const baseURL = process.env.PORTAL_SEARCH_PREVIEW_URL
const index = process.env.PORTAL_SEARCH_PREVIEW_INDEX
if (!baseURL || !index || !searchPreviewIndex.test(index)) {
  throw new Error(
    'Set PORTAL_SEARCH_PREVIEW_URL and PORTAL_SEARCH_PREVIEW_INDEX'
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
