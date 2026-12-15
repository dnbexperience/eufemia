import { describe, expect, it } from 'vitest'
import { getGitHubEditUrl } from '../githubSource'

const sourcePath =
  'packages/dnb-design-system-portal/src/docs/web/components/button/overview.mdx'

describe('getGitHubEditUrl', () => {
  it('uses the provided pull request source repository and branch', () => {
    const source = {
      repository: 'contributor/eufemia',
      editRef: 'fix/button-docs',
      commitSha: 'abc123456789',
    }

    expect(getGitHubEditUrl(sourcePath, source)).toBe(
      `https://github.com/contributor/eufemia/edit/fix/button-docs/${sourcePath}`
    )
  })
})
