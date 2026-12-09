// @vitest-environment node

import path from 'node:path'
import { build } from 'vite'

it.each([
  ['direct Table', 'src/components/table/index.ts', 'default', false],
  ['root Table', 'src/index.ts', 'Table', false],
  ['Table with pageStickyHeader', 'src/index.ts', 'Table', true],
])(
  'splits the sticky header unless imported: %s',
  async (_, entry, member, importStickyHeader) => {
    const packageRoot = path.resolve(__dirname, '../../../..')
    const result = await build({
      configFile: false,
      root: packageRoot,
      logLevel: 'silent',
      define: { 'process.env.NODE_ENV': JSON.stringify('production') },
      plugins: [
        {
          name: 'table-bundle-entry',
          resolveId(id) {
            return id === 'virtual:table-bundle'
              ? '\0virtual:table-bundle'
              : null
          },
          load(id) {
            if (id !== '\0virtual:table-bundle') {
              return null
            }

            const entryPath = JSON.stringify(path.join(packageRoot, entry))
            const stickyPath = JSON.stringify(
              path.join(
                packageRoot,
                'src/components/table/TableStickyHeader.tsx'
              )
            )
            return [
              `export { ${member} as default } from ${entryPath}`,
              importStickyHeader
                ? `export { pageStickyHeader } from ${stickyPath}`
                : '',
            ].join('\n')
          },
        },
      ],
      build: {
        write: false,
        minify: true,
        rolldownOptions: {
          input: 'virtual:table-bundle',
          preserveEntrySignatures: 'strict',
          external: [
            'react',
            'react/jsx-runtime',
            'react-dom',
            'react-dom/client',
          ],
          output: { format: 'es' },
        },
      },
    })

    if (Array.isArray(result) || !('output' in result)) {
      throw new Error('Expected a single production bundle')
    }

    const chunks = result.output.filter((chunk) => chunk.type === 'chunk')
    const chunksByName = new Map(
      chunks.map((chunk) => [chunk.fileName, chunk])
    )
    const initialChunks = new Set(chunks.filter((chunk) => chunk.isEntry))

    for (const chunk of initialChunks) {
      for (const file of chunk.imports) {
        const importedChunk = chunksByName.get(file)
        if (importedChunk) {
          initialChunks.add(importedChunk)
        }
      }
    }

    const stickyChunk = chunks.find((chunk) =>
      Object.entries(chunk.modules).some(
        ([id, details]) =>
          id.endsWith('/table/TableStickyHeader.tsx') &&
          details.renderedLength > 0
      )
    )

    expect(stickyChunk).toBeDefined()
    expect(initialChunks.has(stickyChunk)).toBe(importStickyHeader)
  }
)
