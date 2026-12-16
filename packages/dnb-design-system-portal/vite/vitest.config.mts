import { defineConfig } from 'vitest/config'
import path from 'node:path'

export default defineConfig({
  test: {
    reporters: ['default'],
    include: [
      'vite/__tests__/**/*.test.{ts,tsx}',
      'src/**/__tests__/**/*.test.{ts,tsx}',
    ],
    environment: 'jsdom',
    setupFiles: ['vite/__tests__/setup.ts'],
    css: {
      // Vitest stubs stylesheets even when they are imported as raw text.
      include: [/\.scss\?raw$/],
    },

    // The llm-metadata tool imports portal TypeScript files with Node. Like
    // the portal scripts, hide the reparsing notice for the typeless package.
    execArgv: ['--disable-warning=MODULE_TYPELESS_PACKAGE_JSON'],
  },
  resolve: {
    alias: {
      'portal-query': path.resolve(
        import.meta.dirname,
        'client/shims/portal-query.tsx'
      ),
      'virtual:portal-data': path.resolve(
        import.meta.dirname,
        '__tests__/mocks/virtual-portal-pages.ts'
      ),
      'virtual:portal-pages': path.resolve(
        import.meta.dirname,
        '__tests__/mocks/virtual-portal-pages.ts'
      ),
      'virtual:build-info': path.resolve(
        import.meta.dirname,
        '__tests__/mocks/virtual-build-info.ts'
      ),
    },
  },
})
