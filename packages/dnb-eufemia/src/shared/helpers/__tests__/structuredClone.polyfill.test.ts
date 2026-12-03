// @vitest-environment node

vi.hoisted(() => {
  // Simulate browsers without native structuredClone (e.g. Safari < 15.4)
  vi.stubGlobal('structuredClone', undefined)
})

import { structuredClone } from '../structuredClone'

describe('structuredClone without native support', () => {
  afterAll(() => {
    vi.unstubAllGlobals()
  })

  it('should not let cloned data change the prototype', () => {
    const data = JSON.parse('{"__proto__":{"injected":true},"name":"x"}')

    const cloned = structuredClone(data)

    expect(Object.getPrototypeOf(cloned)).toBe(Object.prototype)
    expect(cloned.injected).toBeUndefined()
    expect(cloned.name).toBe('x')
  })

  it('should clone an invalid Date', () => {
    const cloned = structuredClone({ date: new Date(NaN) })

    expect(cloned.date).toBeInstanceOf(Date)
    expect(Number.isNaN(cloned.date.getTime())).toBe(true)
  })

  it('should keep File and Blob values', async () => {
    const file = new File(['abc'], 'a.pdf', { type: 'application/pdf' })
    const blob = new Blob(['xy'], { type: 'text/plain' })

    const cloned = structuredClone({ file, blob })

    expect(cloned.file).toBeInstanceOf(File)
    expect(cloned.file.name).toBe('a.pdf')
    expect(cloned.file.type).toBe('application/pdf')
    expect(await cloned.file.text()).toBe('abc')
    expect(cloned.blob).toBeInstanceOf(Blob)
    expect(await cloned.blob.text()).toBe('xy')
  })

  it('should keep the files of the other items when an item is removed', () => {
    const list = [
      {
        name: 'A',
        files: [{ id: '1', file: new File(['abc'], 'a.pdf') }],
      },
      { name: 'B', files: [{ id: '2', file: new File(['xy'], 'b.png') }] },
    ]

    const cloned = structuredClone(list)
    cloned.splice(0, 1)

    expect(cloned).toHaveLength(1)
    expect(cloned[0].name).toBe('B')
    expect(cloned[0].files[0].file).toBeInstanceOf(File)
    expect(cloned[0].files[0].file.name).toBe('b.png')
    expect(cloned[0].files[0].file.size).toBe(2)
  })

  it('should keep holes in sparse arrays', () => {
    // eslint-disable-next-line no-sparse-arrays
    const cloned = structuredClone([1, , 3])

    expect(cloned).toHaveLength(3)
    expect(1 in cloned).toBe(false)
  })
})
