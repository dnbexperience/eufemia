import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// main also asserts that string-only forms bundle no Zod or structuredClone
// polyfill. v10 makes no such guarantee, so this fixture does not check it.
export default defineConfig({
  plugins: [react()],
})
