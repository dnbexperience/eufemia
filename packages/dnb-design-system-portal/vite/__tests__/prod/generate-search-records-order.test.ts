// @vitest-environment node
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { afterEach, expect, it, vi } from 'vitest'
import { generateSearchRecords } from '../../search/generate-search-records.ts'

// The order of a directory listing differs between file systems, so the pages
// are returned with tabs before their pages, whatever the file system does.
vi.mock('../../client/plugins/portal-pages.ts', async (importOriginal) => {
  const actual =
    await importOriginal<
      typeof import('../../client/plugins/portal-pages.ts')
    >()
  return {
    ...actual,
    getPortalPages: (
      ...args: Parameters<typeof actual.getPortalPages>
    ) => {
      const pages = actual.getPortalPages(...args)
      return {
        ...pages,
        files: [...pages.files].sort((a, b) =>
          b.slug.localeCompare(a.slug)
        ),
      }
    },
  }
})

let directory: string
afterEach(async () => {
  await fs.rm(directory, { recursive: true, force: true })
})

it('indexes a page before its tabs, so the page wins equal scores', async () => {
  directory = await fs.mkdtemp(path.join(os.tmpdir(), 'portal-search-'))
  await fs.mkdir(path.join(directory, 'button'), { recursive: true })
  await fs.writeFile(
    path.join(directory, 'button.mdx'),
    '---\ntitle: Button\nsearch: action\nshowTabs: true\n---\n## Overview\nButton overview.'
  )
  await fs.writeFile(
    path.join(directory, 'button/properties.mdx'),
    '---\nshowTabs: true\n---\n## Properties\nButton properties.'
  )

  const slugs = (await generateSearchRecords({ docsDir: directory })).map(
    ({ slug }) => slug
  )
  expect(slugs.indexOf('button')).toBeLessThan(
    slugs.indexOf('button/properties')
  )
})
