import { appendFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import {
  searchIndexMetaName,
  searchOrigin,
  searchPath,
  type SearchPlatform,
  type SearchResponse,
} from 'eufemia-portal-search/config'
import waitForApp from './shared/waitForApp'

const digest = process.env.PORTAL_SEARCH_PREVIEW_DIGEST
const shortcutUrl = '/web/components/search/#keyboard-shortcut'

test('serves the preview index from AWS and opens a documentation anchor', async ({
  page,
  browser,
  browserName,
}) => {
  const version = browserName + ' ' + browser.version()
  console.log(version)
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(
      process.env.GITHUB_STEP_SUMMARY,
      '\nBrowser version tested: ' + version + '\n'
    )
  }

  await page.goto('/web/components/overview/')
  await waitForApp(page)
  await expect(
    page.locator('meta[name="' + searchIndexMetaName + '"]')
  ).toHaveAttribute('content', digest)

  const input = page.locator('#portal-search')
  const shortcutOption = page
    .getByRole('option')
    .filter({ hasText: 'Keyboard shortcut' })
    .filter({ hasText: 'Search' })
    .first()

  const resultsFor = async (
    query: string,
    platform: SearchPlatform,
    interact: () => Promise<void>
  ) => {
    const [response] = await Promise.all([
      page.waitForResponse((response) => {
        const url = new URL(response.url())
        return (
          url.origin === searchOrigin &&
          url.pathname === searchPath &&
          url.searchParams.get('q') === query &&
          url.searchParams.get('platform') === platform
        )
      }),
      interact(),
    ])
    expect(response.status()).toBe(200)
    expect(new URL(response.url()).searchParams.get('index')).toBe(digest)
    const result: SearchResponse = await response.json()
    expect(result.index).toBe(digest)
    return result.hits
  }

  const webResults = await resultsFor('keyboard shortcut', 'web', () =>
    input.fill('keyboard shortcut')
  )
  expect(webResults[0]).toMatchObject({
    url: shortcutUrl,
    snippet: expect.stringMatching(/\S/),
  })
  await shortcutOption.click()
  await expect(page).toHaveURL(shortcutUrl)
  await expect(
    page.getByRole('heading', { name: 'Keyboard shortcut', level: 4 })
  ).toBeFocused()

  await resultsFor('icons', 'web', () => input.fill('icons'))
  const iconsOption = page
    .getByRole('option')
    .filter({ hasText: 'Browse all Eufemia icons by category' })
    .first()
  await expect(iconsOption).toBeVisible()
  for (const [platform, name] of [
    ['ios', 'iOS'],
    ['android', 'Android'],
    ['web', 'Web'],
  ] as const) {
    const radio = page.getByRole('radio', { name, exact: true })
    const hits = await resultsFor('icons', platform, () => radio.click())
    await expect(radio).toBeChecked()
    expect(hits).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ url: '/collections/icons/' }),
      ])
    )
    expect(hits.some(({ url }) => url.startsWith('/web/'))).toBe(
      platform === 'web'
    )
    await expect(iconsOption).toBeVisible()
  }
})
