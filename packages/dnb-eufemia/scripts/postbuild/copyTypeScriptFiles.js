/**
 * Copy additional files recursively
 *
 */

import fs from 'fs-extra'
import path from 'path'
import globby from 'globby'
import { transformTypeDeclarations } from './transformTypeDeclarations'

if (require.main === module) {
  copyTypeScriptFiles(process.env.OUT_DIR)
}

async function copyTypeScriptFiles(dist) {
  const globbyFiles = ['./src/**/*.d.ts']

  const files = await globby(globbyFiles)

  for await (const file of files) {
    const src = path.resolve(file)
    const dest = path.resolve(dist, file.replace('/src/', '/'))

    await fs.copy(src, dest, {
      overwrite: false,
      errorOnExist: false,
    })
  }

  await transformTypeDeclarations(dist, {
    esm: path.basename(path.resolve(dist)) !== 'cjs',
  })
}
