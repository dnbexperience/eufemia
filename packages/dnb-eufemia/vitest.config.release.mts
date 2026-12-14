/**
 * Vitest configuration for the release tooling tests.
 *
 * The release scripts and these tests are kept identical to main, where the
 * test suite runs on Vitest, so release hardening can be carried over to this
 * maintenance branch without rewriting the tests.
 */

import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    reporters: ['default'],
    globals: true,
    environment: 'node',
    include: [
      'scripts/postbuild/__tests__/getNextReleaseVersion.test.ts',
      'scripts/postbuild/__tests__/releaseNotifications.test.ts',
      'scripts/postbuild/__tests__/releasePublishedVersion.test.ts',
      'scripts/postbuild/__tests__/validatePackageContents.test.ts',
      'scripts/postbuild/__tests__/verifyReleaseVersion.test.ts',
      'scripts/postbuild/__tests__/writeReleaseConfig.test.ts',
    ],
    testTimeout: 30000,
  },
})
