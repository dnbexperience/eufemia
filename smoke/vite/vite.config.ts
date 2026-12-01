import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'assert-forms-dependencies',
      generateBundle(_, bundle) {
        for (const output of Object.values(bundle)) {
          if (output.type !== 'chunk') {
            continue
          }

          for (const [id, module] of Object.entries(output.modules)) {
            if (module.renderedLength === 0) {
              continue
            }

            if (/[/\\]node_modules[/\\]zod[/\\]/.test(id)) {
              this.error(
                `Forms with these fields must not bundle Zod: ${id}`
              )
            }

            if (
              /[/\\]node_modules[/\\]@ungap[/\\]structured-clone[/\\]/.test(
                id
              )
            ) {
              this.error(
                `Forms already provides a structuredClone fallback. Do not bundle a second one: ${id}`
              )
            }
          }
        }
      },
    },
  ],
})
