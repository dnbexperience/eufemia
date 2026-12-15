/**
 * Scripts test
 *
 */

import fs from 'fs-extra'
import {
  prepareTemplates,
  processComponents,
  processFragments,
  processElements,
  processExtensions,
  processMainIndex,
} from '../prepareTemplates'

vi.mock('ora', () => {
  return {
    default: vi.fn(() => ({
      start: vi.fn(),
      info: vi.fn(),
      warn: vi.fn(),
      succeed: vi.fn(),
      fail: vi.fn(),
    })),
  }
})

vi.mock('fs-extra', async () => {
  const actual =
    await vi.importActual<typeof import('fs-extra')>('fs-extra')
  const actualModule = 'default' in actual ? actual.default : actual

  const module = {
    ...actualModule,
    writeFile: vi.fn().mockResolvedValue(false),
    readdir: vi.fn((source) => {
      if (/\/components\/?$/.test(source)) {
        return ['component-a', 'component-b']
      }
      if (/\/elements\/?$/.test(source)) {
        return ['element-a', 'element-b', 'TypographyRebels']
      }
      if (/\/extensions\/?$/.test(source)) {
        return ['extension-a', 'extension-b']
      }
      if (/\/fragments\/?$/.test(source)) {
        return ['fragment-a', 'fragment-b']
      }

      return []
    }),
    lstatSync: vi.fn(() => {
      return {
        isDirectory: vi.fn(() => true),
        isFile: vi.fn(() => true),
      }
    }),
  }

  return {
    ...module,
    default: module,
  }
})

describe('prepareTemplates', () => {
  it('has to call writeFile a certain time', async () => {
    const writeFile = vi.fn()
    vi.spyOn(fs, 'writeFile').mockImplementation(writeFile)

    await prepareTemplates()

    expect(writeFile).toHaveBeenCalledTimes(15)
  })

  it('has to write "main index" file', async () => {
    const writeFile = vi.fn()
    vi.spyOn(fs, 'writeFile').mockImplementation(writeFile)

    const components = await processComponents()
    const elements = await processElements()
    await processMainIndex({ components, elements })

    expect(writeFile).toHaveBeenCalledTimes(9)

    const dest9 = expect.stringContaining('/src/index.ts')
    expect(writeFile).toHaveBeenNthCalledWith(
      9,
      dest9,
      expect.stringContaining(`export default {}`)
    )
    expect(writeFile).toHaveBeenNthCalledWith(
      9,
      dest9,
      expect.stringContaining(
        `export { ComponentA, ComponentB, ElementA, ElementB }`
      )
    )
    expect(writeFile).toHaveBeenNthCalledWith(
      9,
      dest9,
      expect.stringContaining(
        `import ElementB from './elements/element-b'`
      )
    )
    expect(writeFile).toHaveBeenNthCalledWith(
      9,
      dest9,
      expect.stringContaining(
        `import ElementA from './elements/element-a'`
      )
    )
    expect(writeFile).toHaveBeenNthCalledWith(
      9,
      dest9,
      expect.stringContaining(
        `import ComponentB from './components/component-b/ComponentB'`
      )
    )
    expect(writeFile).toHaveBeenNthCalledWith(
      9,
      dest9,
      expect.stringContaining(
        `import ComponentA from './components/component-a/ComponentA'`
      )
    )
  })

  it('has to write "components" files', async () => {
    const writeFile = vi.fn()
    vi.spyOn(fs, 'writeFile').mockImplementation(writeFile)

    await processComponents()

    expect(writeFile).toHaveBeenCalledTimes(4)

    const dest1 = expect.stringContaining('/src/components/index.ts')
    expect(writeFile).toHaveBeenNthCalledWith(
      1,
      dest1,
      expect.stringContaining(
        `import ComponentA from './component-a/ComponentA'`
      )
    )
    expect(writeFile).toHaveBeenNthCalledWith(
      1,
      dest1,
      expect.stringContaining(
        `import ComponentB from './component-b/ComponentB'`
      )
    )
    expect(writeFile).toHaveBeenNthCalledWith(
      1,
      dest1,
      expect.stringContaining(`export { ComponentA, ComponentB }`)
    )

    const dest2 = expect.stringContaining('/src/components/lib.ts')
    expect(writeFile).toHaveBeenNthCalledWith(
      2,
      dest2,
      expect.stringContaining(
        `import ComponentA from './component-a/ComponentA'`
      )
    )
    expect(writeFile).toHaveBeenNthCalledWith(
      2,
      dest2,
      expect.stringContaining(
        `import ComponentB from './component-b/ComponentB'`
      )
    )
    expect(writeFile).toHaveBeenNthCalledWith(
      2,
      dest2,
      expect.stringContaining(`export { ComponentA, ComponentB }`)
    )

    const dest3 = expect.stringContaining('/src/components/ComponentA.ts')
    expect(writeFile).toHaveBeenNthCalledWith(
      3,
      dest3,
      expect.stringContaining(
        `import ComponentA from './component-a/ComponentA'`
      )
    )
    expect(writeFile).toHaveBeenNthCalledWith(
      3,
      dest3,
      expect.stringContaining(`export * from './component-a/ComponentA'`)
    )
    expect(writeFile).toHaveBeenNthCalledWith(
      3,
      dest3,
      expect.stringContaining(`export default ComponentA`)
    )

    const dest4 = expect.stringContaining('/src/components/ComponentB.ts')
    expect(writeFile).toHaveBeenNthCalledWith(
      4,
      dest4,
      expect.stringContaining(
        `import ComponentB from './component-b/ComponentB'`
      )
    )
    expect(writeFile).toHaveBeenNthCalledWith(
      4,
      dest4,
      expect.stringContaining(`export * from './component-b/ComponentB'`)
    )
    expect(writeFile).toHaveBeenNthCalledWith(
      4,
      dest4,
      expect.stringContaining(`export default ComponentB`)
    )
  })

  it('keeps the template comment out of the generated export files', async () => {
    const writeFile = vi.fn()
    vi.spyOn(fs, 'writeFile').mockImplementation(writeFile)

    await processComponents()

    const [, content] = writeFile.mock.calls.find(([file]) =>
      String(file).endsWith('/src/components/ComponentA.ts')
    )
    expect(content).not.toContain('prepareComponentAs')
    expect(content).not.toContain('Library Index')
    expect(content).toContain('auto generated by using "prepareTemplates"')
  })

  it('has to write "fragments" files', async () => {
    const writeFile = vi.fn()
    vi.spyOn(fs, 'writeFile').mockImplementation(writeFile)

    await processFragments()

    expect(writeFile).toHaveBeenCalledTimes(4)

    const dest1 = expect.stringContaining('/src/fragments/index.ts')
    expect(writeFile).toHaveBeenNthCalledWith(
      1,
      dest1,
      expect.stringContaining(`export { FragmentA, FragmentB }`)
    )

    const dest2 = expect.stringContaining('/src/fragments/lib.ts')
    expect(writeFile).toHaveBeenNthCalledWith(
      2,
      dest2,
      expect.stringContaining(`export { FragmentA, FragmentB }`)
    )

    const dest3 = expect.stringContaining('/fragments/FragmentA.ts')
    expect(writeFile).toHaveBeenNthCalledWith(
      3,
      dest3,
      expect.stringContaining(
        `import FragmentA from './fragment-a/FragmentA'`
      )
    )

    const dest4 = expect.stringContaining('/fragments/FragmentB.ts')
    expect(writeFile).toHaveBeenNthCalledWith(
      4,
      dest4,
      expect.stringContaining(`export * from './fragment-b/FragmentB'`)
    )
  })

  it('has to write "elements" files', async () => {
    const writeFile = vi.fn()
    vi.spyOn(fs, 'writeFile').mockImplementation(writeFile)

    await processElements()

    expect(writeFile).toHaveBeenCalledTimes(4)

    const dest1 = expect.stringContaining('/src/elements/index.ts')
    expect(writeFile).toHaveBeenNthCalledWith(
      1,
      dest1,
      expect.stringContaining(`export { ElementA, ElementB }`)
    )

    const dest2 = expect.stringContaining('/src/elements/lib.ts')
    expect(writeFile).toHaveBeenNthCalledWith(
      2,
      dest2,
      expect.stringContaining(`export { ElementA, ElementB }`)
    )

    for (const [, content] of writeFile.mock.calls) {
      expect(content).not.toContain('TypographyRebels')
    }
  })

  it('has to write "extensions" files', async () => {
    const writeFile = vi.fn()
    vi.spyOn(fs, 'writeFile').mockImplementation(writeFile)

    await processExtensions()

    expect(writeFile).toHaveBeenCalledTimes(2)

    const dest1 = expect.stringContaining('/src/extensions/index.ts')
    expect(writeFile).toHaveBeenNthCalledWith(
      1,
      dest1,
      expect.stringContaining(`export { ExtensionA, ExtensionB }`)
    )

    const dest2 = expect.stringContaining('/src/extensions/lib.ts')
    expect(writeFile).toHaveBeenNthCalledWith(
      2,
      dest2,
      expect.stringContaining(`return { ExtensionA, ExtensionB }`)
    )
  })
})
