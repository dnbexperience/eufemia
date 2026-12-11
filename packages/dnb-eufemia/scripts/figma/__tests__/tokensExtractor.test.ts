import {
  convertExpressiveColors,
  convertVariablesToTokens,
  extractTokens,
  TOKEN_EXPORTS,
  warnAboutSkippedModes,
  type FigmaLocalVariables,
} from '../tasks/tokensExtractor'
import { createFigmaClient } from '../helpers/figmaClient'
import { existsSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'path'
import fs from 'fs-extra'
import { log } from '../../lib'

vi.mock('../helpers/figmaClient', () => ({ createFigmaClient: vi.fn() }))

const white = { r: 1, g: 1, b: 1, a: 1 }
const green = { r: 0, g: 0.4470588266849518, b: 0.4470588266849518, a: 1 }

/** The remaining brand modes only exist so every configured export can be written */
const restModes = ['1:2', '1:3', '1:4', '1:5', '1:6']
const inAllModes = <Value>(value: Value) =>
  Object.fromEntries(restModes.map((modeId) => [modeId, value]))

const meta: FigmaLocalVariables = {
  variableCollections: {
    'VariableCollectionId:53684:1279': {
      id: 'VariableCollectionId:53684:1279',
      name: 'brand',
      modes: [
        { modeId: '1:0', name: 'dnb-light' },
        { modeId: '1:1', name: 'dnb-dark' },
        { modeId: '1:2', name: 'sbanken-light' },
        { modeId: '1:3', name: 'sbanken-dark' },
        { modeId: '1:4', name: 'dnbcarnegie-light' },
        { modeId: '1:5', name: 'dnbeiendom-light' },
        { modeId: '1:6', name: 'dnbeiendom-dark' },
      ],
      defaultModeId: '1:0',
      variableIds: [
        'VariableID:1:2',
        'VariableID:1:3',
        'VariableID:1:4',
        'VariableID:1:5',
      ],
    },
    'VariableCollectionId:abc/5552:1080': {
      id: 'VariableCollectionId:abc/5552:1080',
      name: 'colors',
      modes: [{ modeId: '9:0', name: 'color' }],
      defaultModeId: '9:0',
      variableIds: [
        'VariableID:def/5552:1666',
        'VariableID:def/5552:1667',
      ],
    },
  },
  variables: {
    'VariableID:1:2': {
      id: 'VariableID:1:2',
      name: 'color/background/page-background',
      variableCollectionId: 'VariableCollectionId:53684:1279',
      resolvedType: 'COLOR',
      valuesByMode: {
        '1:0': { type: 'VARIABLE_ALIAS', id: 'VariableID:def/5552:1666' },
        '1:1': green,
        ...inAllModes(green),
      },
      description: 'The page background',
      scopes: ['FRAME_FILL'],
      codeSyntax: { WEB: '--token-color-background-page-background' },
    },
    'VariableID:1:3': {
      id: 'VariableID:1:3',
      name: 'radius/interactive',
      variableCollectionId: 'VariableCollectionId:53684:1279',
      resolvedType: 'FLOAT',
      valuesByMode: { '1:0': 4, '1:1': 4, ...inAllModes(4) },
      hiddenFromPublishing: true,
      scopes: [],
      codeSyntax: {},
    },
    'VariableID:1:4': {
      id: 'VariableID:1:4',
      name: 'font/weight/basis',
      variableCollectionId: 'VariableCollectionId:53684:1279',
      resolvedType: 'STRING',
      valuesByMode: {
        '1:0': 'Regular',
        '1:1': 'Regular',
        ...inAllModes('Regular'),
      },
      scopes: ['FONT_STYLE'],
    },
    // Shares its name with the "font/weight" group above
    'VariableID:1:5': {
      id: 'VariableID:1:5',
      name: 'font/weight',
      variableCollectionId: 'VariableCollectionId:53684:1279',
      resolvedType: 'STRING',
      valuesByMode: {
        '1:0': 'Medium',
        '1:1': 'Medium',
        ...inAllModes('Medium'),
      },
      scopes: [],
    },
    'VariableID:def/5552:1666': {
      id: 'VariableID:def/5552:1666',
      name: 'dnb/greyscale/0',
      variableCollectionId: 'VariableCollectionId:abc/5552:1080',
      resolvedType: 'COLOR',
      valuesByMode: { '9:0': white },
      scopes: ['ALL_SCOPES'],
    },
    'VariableID:def/5552:1667': {
      id: 'VariableID:def/5552:1667',
      name: 'dnb/greyscale/0/40',
      variableCollectionId: 'VariableCollectionId:abc/5552:1080',
      resolvedType: 'COLOR',
      valuesByMode: { '9:0': { ...white, a: 0.4 } },
      scopes: ['ALL_SCOPES'],
    },
  },
}

const expressiveCollectionId = 'VariableCollectionId:3:0'
const expressiveModeId = '3:1'
const publishedColorId = 'VariableID:3:2'
const expressiveColor = {
  id: publishedColorId,
  name: 'Sbanken/Campaign/expressive/deep-umber',
  variableCollectionId: expressiveCollectionId,
  resolvedType: 'COLOR',
  valuesByMode: {
    [expressiveModeId]: {
      type: 'VARIABLE_ALIAS',
      id: 'VariableID:def/5552:1667',
    },
  },
  codeSyntax: { WEB: '--expressive-sbanken-campaign-deep-umber' },
} satisfies FigmaLocalVariables['variables'][string]

const expressiveMeta = (
  ...variables: FigmaLocalVariables['variables'][string][]
): FigmaLocalVariables => ({
  variableCollections: {
    ...meta.variableCollections,
    [expressiveCollectionId]: {
      id: expressiveCollectionId,
      name: 'Expressive colors',
      modes: [{ modeId: expressiveModeId, name: 'Default' }],
      defaultModeId: expressiveModeId,
      variableIds: variables.map(({ id }) => id),
    },
  },
  variables: {
    ...meta.variables,
    ...Object.fromEntries(
      variables.map((variable) => [variable.id, variable])
    ),
  },
})

beforeEach(() => {
  vi.clearAllMocks()
  vi.spyOn(fs, 'outputFile').mockResolvedValue(undefined)
  vi.stubEnv('FIGMA_RAW_RESPONSE_FILE', undefined)
  vi.spyOn(log, 'info').mockImplementation(vi.fn())
  vi.spyOn(log, 'warn').mockImplementation(vi.fn())
  // On CI, a warning would otherwise add a real annotation to the run
  vi.stubEnv('GITHUB_ACTIONS', 'false')
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

/** A second collection named "brand", as Figma allows */
const withDuplicateBrand: FigmaLocalVariables = {
  variableCollections: {
    ...meta.variableCollections,
    'VariableCollectionId:2:1': {
      ...meta.variableCollections['VariableCollectionId:53684:1279'],
      id: 'VariableCollectionId:2:1',
      variableIds: ['VariableID:2:2'],
    },
  },
  variables: {
    ...meta.variables,
    'VariableID:2:2': {
      ...meta.variables['VariableID:1:2'],
      id: 'VariableID:2:2',
      variableCollectionId: 'VariableCollectionId:2:1',
    },
  },
}

describe('TOKEN_EXPORTS', () => {
  it('pins every brand export to the same collection id', () => {
    const ids = new Set(
      TOKEN_EXPORTS.filter(({ collection }) => collection === 'brand').map(
        ({ collectionId }) => collectionId
      )
    )

    expect(ids).toEqual(new Set(['VariableCollectionId:53684:1279']))
  })
})

describe('convertVariablesToTokens', () => {
  it('rejects a semantic token whose WEB code syntax names another token', () => {
    expect(() =>
      convertVariablesToTokens({
        meta: {
          ...meta,
          variables: {
            ...meta.variables,
            'VariableID:1:2': {
              ...meta.variables['VariableID:1:2'],
              codeSyntax: { WEB: '--token-color-background-neutral' },
            },
          },
        },
        collection: 'brand',
        mode: 'dnb-light',
      })
    ).toThrow(
      'The Figma variable "color/background/page-background" must use WEB code syntax "--token-color-background-page-background", but has "--token-color-background-neutral"'
    )
  })

  it('converts an aliased color to the resolved value and alias data', () => {
    const tokens = convertVariablesToTokens({
      meta,
      collection: 'brand',
      mode: 'dnb-light',
    })

    expect(tokens.color).toEqual({
      background: {
        'page-background': {
          $type: 'color',
          $value: {
            colorSpace: 'srgb',
            components: [1, 1, 1],
            alpha: 1,
            hex: '#FFFFFF',
          },
          $description: 'The page background',
          $extensions: {
            'com.figma.variableId': 'VariableID:1:2',
            'com.figma.scopes': ['FRAME_FILL'],
            'com.figma.codeSyntax': {
              WEB: '--token-color-background-page-background',
            },
            'com.figma.aliasData': {
              targetVariableId: 'VariableID:def/5552:1666',
              targetVariableName: 'dnb/greyscale/0',
              targetVariableSetId: 'VariableCollectionId:abc/5552:1080',
              targetVariableSetName: 'colors',
            },
          },
        },
      },
    })
  })

  it('reads the requested mode', () => {
    const tokens = convertVariablesToTokens({
      meta,
      collection: 'brand',
      mode: 'dnb-dark',
    })

    expect(tokens).toMatchObject({
      color: {
        background: {
          'page-background': {
            $value: {
              components: [0, 0.4470588266849518, 0.4470588266849518],
              alpha: 1,
              hex: '#007272',
            },
            $extensions: expect.not.objectContaining({
              'com.figma.aliasData': expect.anything(),
            }),
          },
        },
      },
      $extensions: { 'com.figma.modeName': 'dnb-dark' },
    })
  })

  it('omits empty scopes, code syntax and descriptions', () => {
    const tokens = convertVariablesToTokens({
      meta,
      collection: 'brand',
      mode: 'dnb-light',
    })

    expect(tokens.radius).toEqual({
      interactive: {
        $type: 'number',
        $value: 4,
        $extensions: {
          'com.figma.variableId': 'VariableID:1:3',
          'com.figma.hiddenFromPublishing': true,
        },
      },
    })
  })

  it('nests a variable that shares its name with a group as "$root"', () => {
    const tokens = convertVariablesToTokens({
      meta,
      collection: 'brand',
      mode: 'dnb-light',
    })

    expect(tokens.font).toMatchObject({
      weight: {
        basis: { $type: 'string', $value: 'Regular' },
        $root: { $type: 'string', $value: 'Medium' },
      },
    })
  })

  it('marks string variables with the original Figma type', () => {
    const tokens = convertVariablesToTokens({
      meta,
      collection: 'brand',
      mode: 'dnb-light',
    })

    expect(tokens.font['weight'].basis.$extensions).toMatchObject({
      'com.figma.type': 'string',
    })
  })

  it('converts a single mode collection', () => {
    const tokens = convertVariablesToTokens({
      meta,
      collection: 'colors',
      mode: 'color',
    })

    expect(tokens).toMatchObject({
      dnb: {
        greyscale: {
          '0': {
            '40': {
              $value: { alpha: 0.4, hex: '#FFFFFF' },
            },
            $root: { $value: { alpha: 1, hex: '#FFFFFF' } },
          },
        },
      },
      $extensions: { 'com.figma.modeName': 'color' },
    })
  })

  it('throws when the collection is unknown', () => {
    expect(() =>
      convertVariablesToTokens({
        meta,
        collection: 'spacing',
        mode: 'spacing',
      })
    ).toThrow(
      'Expected exactly one Figma variable collection named "spacing", found 0'
    )
  })

  it('takes the pinned collection when two share a name', () => {
    const tokens = convertVariablesToTokens({
      meta: withDuplicateBrand,
      collection: 'brand',
      collectionId: 'VariableCollectionId:53684:1279',
      mode: 'dnb-light',
    })

    expect(tokens.radius).toBeDefined()
  })

  it('skips a deleted variable that shares its name with a live one', () => {
    const brand =
      meta.variableCollections['VariableCollectionId:53684:1279']
    const live = meta.variables['VariableID:1:2']

    const tokens = convertVariablesToTokens({
      meta: {
        variableCollections: {
          ...meta.variableCollections,
          'VariableCollectionId:53684:1279': {
            ...brand,
            variableIds: [...brand.variableIds, 'VariableID:1:6'],
          },
        },
        variables: {
          ...meta.variables,
          'VariableID:1:6': {
            ...live,
            id: 'VariableID:1:6',
            deletedButReferenced: true,
          },
        },
      },
      collection: 'brand',
      collectionId: 'VariableCollectionId:53684:1279',
      mode: 'dnb-light',
    })

    expect(
      tokens.color['background']['page-background'].$extensions[
        'com.figma.variableId'
      ]
    ).toBe('VariableID:1:2')
  })

  it('sorts variables by name, with numbers in numeric order', () => {
    const brand =
      meta.variableCollections['VariableCollectionId:53684:1279']
    const basis = meta.variables[brand.variableIds[3]]
    const named = (id: string, name: string) => ({ ...basis, id, name })

    const tokens = convertVariablesToTokens({
      meta: {
        variableCollections: {
          ...meta.variableCollections,
          'VariableCollectionId:53684:1279': {
            ...brand,
            variableIds: [
              ...brand.variableIds,
              'VariableID:2:1',
              'VariableID:2:2',
              'VariableID:2:3',
            ],
          },
        },
        variables: {
          ...meta.variables,
          'VariableID:2:1': named('VariableID:2:1', 'space/step-10'),
          'VariableID:2:2': named('VariableID:2:2', 'space/step-2'),
          'VariableID:2:3': named('VariableID:2:3', 'space-alt/step'),
        },
      },
      collection: 'brand',
      collectionId: 'VariableCollectionId:53684:1279',
      mode: 'dnb-light',
    })

    expect(Object.keys(tokens)).toEqual([
      'color',
      'font',
      'radius',
      'space',
      'space-alt',
      '$extensions',
    ])
    expect(Object.keys(tokens.space)).toEqual(['step-2', 'step-10'])
  })

  it('throws when the pinned collection is gone', () => {
    expect(() =>
      convertVariablesToTokens({
        meta: withDuplicateBrand,
        collection: 'brand',
        collectionId: 'VariableCollectionId:9:9',
        mode: 'dnb-light',
      })
    ).toThrow(
      'Expected exactly one Figma variable collection named "brand" with the id "VariableCollectionId:9:9", found 0'
    )
  })

  it('names the available modes when the mode is unknown', () => {
    expect(() =>
      convertVariablesToTokens({
        meta,
        collection: 'brand',
        mode: 'non-exported-name',
      })
    ).toThrow(
      'has no mode named "non-exported-name", only: dnb-light, dnb-dark'
    )
  })

  it('throws when an alias points outside of the response', () => {
    expect(() =>
      convertVariablesToTokens({
        meta: {
          ...meta,
          variables: {
            ...meta.variables,
            'VariableID:1:2': {
              ...meta.variables['VariableID:1:2'],
              valuesByMode: {
                '1:0': { type: 'VARIABLE_ALIAS', id: 'VariableID:9:9' },
              },
            },
          },
        },
        collection: 'brand',
        mode: 'dnb-light',
      })
    ).toThrow('points to a variable that is not part of the response')
  })

  const withColorValue = (value) => ({
    ...meta,
    variables: {
      ...meta.variables,
      'VariableID:1:2': {
        ...meta.variables['VariableID:1:2'],
        valuesByMode: { '1:0': value },
      },
    },
  })

  const pageBackground = (metaWithValue: FigmaLocalVariables) =>
    convertVariablesToTokens({
      meta: metaWithValue,
      collection: 'brand',
      collectionId: 'VariableCollectionId:53684:1279',
      mode: 'dnb-light',
    }).color['background']['page-background']

  it('combines a composed color into components and alpha', () => {
    const tokens = pageBackground(
      withColorValue({ color: { r: 0, g: 0, b: 0 }, opacity: 30 })
    )

    expect(tokens.$value).toEqual({
      colorSpace: 'srgb',
      components: [0, 0, 0],
      alpha: 0.30000001192092896,
      hex: '#000000',
    })
  })

  it('resolves the alias and the opacity of a composed color', () => {
    const tokens = pageBackground(
      withColorValue({
        color: { type: 'VARIABLE_ALIAS', id: 'VariableID:def/5552:1666' },
        opacity: 40,
      })
    )

    expect(tokens.$value).toEqual({
      colorSpace: 'srgb',
      components: [1, 1, 1],
      alpha: 0.4000000059604645,
      hex: '#FFFFFF',
    })
  })

  it('writes the composition of a composed color like Figma does', () => {
    const tokens = pageBackground(
      withColorValue({
        color: { type: 'VARIABLE_ALIAS', id: 'VariableID:def/5552:1666' },
        opacity: 40,
      })
    )

    expect(tokens.$extensions['com.figma.aliasData']).toBeUndefined()
    expect(tokens.$extensions['com.figma.composedColor']).toEqual({
      colorArg: {
        type: 'alias',
        alias: {
          targetVariableId: 'VariableID:def/5552:1666',
          targetVariableName: 'dnb/greyscale/0',
          targetVariableSetId: 'VariableCollectionId:abc/5552:1080',
          targetVariableSetName: 'colors',
        },
      },
      opacityArg: { type: 'number', value: 40 },
    })
  })

  it('replaces the alpha of the aliased color with the aliased opacity', () => {
    const tokens = pageBackground(
      withColorValue({
        color: { type: 'VARIABLE_ALIAS', id: 'VariableID:def/5552:1667' },
        opacity: { type: 'VARIABLE_ALIAS', id: 'VariableID:1:3' },
      })
    )

    expect(tokens.$value.alpha).toBe(Math.fround(0.04))
  })

  it('rejects a color value that is not plain sRGB components', () => {
    expect(() => pageBackground(withColorValue({ r: 1, g: 1 }))).toThrow(
      'has a color value that is not plain sRGB components'
    )
  })
})

describe('convertExpressiveColors', () => {
  it.each([
    ['Sbanken/deep-umber', 'Invalid Expressive color name'],
    [
      'Sbanken/Campaign/expressive/Deep Umber',
      'Invalid Expressive color name',
    ],
    ['Sbanken/expressive/deep-umber', 'must use WEB code syntax'],
  ])('rejects %s when its naming is inconsistent', (name, message) => {
    const variable = { ...expressiveColor, name }
    expect(() =>
      convertExpressiveColors(expressiveMeta(variable), [variable])
    ).toThrow(message)
  })

  it('rejects names that flatten to the same CSS property', () => {
    const anotherColor = {
      ...expressiveColor,
      id: 'VariableID:3:3',
      name: 'Sbanken/expressive/campaign-deep-umber',
    }

    expect(() =>
      convertExpressiveColors(
        expressiveMeta(expressiveColor, anotherColor),
        [expressiveColor, anotherColor]
      )
    ).toThrow(
      'Multiple Expressive colors map to "--expressive-sbanken-campaign-deep-umber"'
    )
  })

  it('requires a single mode', () => {
    const local = expressiveMeta(expressiveColor)
    local.variableCollections[expressiveCollectionId].modes.push({
      modeId: '3:4',
      name: 'Dark',
    })

    expect(() =>
      convertExpressiveColors(local, [expressiveColor])
    ).toThrow('must have a single Figma mode')
  })
})

describe('warnAboutSkippedModes', () => {
  it('stays quiet when Figma has no mode beyond the exported ones', () => {
    warnAboutSkippedModes(meta)

    expect(log.warn).not.toHaveBeenCalled()
  })

  it('warns when Figma has a mode that is not exported', () => {
    warnAboutSkippedModes({
      ...meta,
      variableCollections: {
        ...meta.variableCollections,
        'VariableCollectionId:53684:1279': {
          ...meta.variableCollections['VariableCollectionId:53684:1279'],
          modes: [
            ...meta.variableCollections['VariableCollectionId:53684:1279']
              .modes,
            { modeId: '1:9', name: 'non-exported-name' },
          ],
        },
      },
    })

    expect(log.warn).toHaveBeenCalledWith(
      expect.stringContaining(
        'The variable collection "brand" has modes that are not exported: non-exported-name'
      )
    )
  })

  it('annotates the skipped modes when it runs in a workflow', () => {
    const write = vi
      .spyOn(process.stdout, 'write')
      .mockImplementation(vi.fn())
    vi.stubEnv('GITHUB_ACTIONS', 'true')

    warnAboutSkippedModes({
      ...meta,
      variableCollections: {
        ...meta.variableCollections,
        'VariableCollectionId:53684:1279': {
          ...meta.variableCollections['VariableCollectionId:53684:1279'],
          modes: [
            ...meta.variableCollections['VariableCollectionId:53684:1279']
              .modes,
            { modeId: '1:9', name: 'non-exported-name' },
          ],
        },
      },
    })

    expect(write).toHaveBeenCalledWith(
      expect.stringContaining(
        '::warning::The variable collection "brand" has modes that are not exported: non-exported-name'
      )
    )
  })

  it('ignores a collection that is not exported', () => {
    warnAboutSkippedModes({
      ...meta,
      variableCollections: {
        ...meta.variableCollections,
        'VariableCollectionId:3:1': {
          id: 'VariableCollectionId:3:1',
          name: 'screen-size',
          modes: [{ modeId: '3:0', name: 'small' }],
          defaultModeId: '3:0',
          variableIds: [],
        },
      },
    })

    expect(log.warn).not.toHaveBeenCalled()
  })
})

describe('extractTokens', () => {
  it('throws without a Figma file', async () => {
    await expect(extractTokens()).rejects.toThrow('FIGMA_TOKENS_FILE')
  })

  it('rejects a file key that could alter the request path', async () => {
    const get = vi.fn()
    vi.mocked(createFigmaClient).mockReturnValue({
      client: { get },
    } as unknown as ReturnType<typeof createFigmaClient>)

    for (const figmaFile of ['..', 'a/b', 'key with space', 'x?y=1']) {
      await expect(extractTokens({ figmaFile })).rejects.toThrow(
        'Expected an alphanumeric key'
      )
    }

    expect(get).not.toHaveBeenCalled()
  })

  it('writes one file per configured collection mode', async () => {
    const writeFile = vi
      .spyOn(fs, 'writeFile')
      .mockResolvedValue(undefined)
    const get = vi.fn().mockResolvedValue({ data: { meta } })
    vi.mocked(createFigmaClient).mockReturnValue({
      client: { get },
    } as unknown as ReturnType<typeof createFigmaClient>)

    const files = await extractTokens({
      figmaFile: 'filekey123',
      tokensDir: '/tokens',
    })

    expect(get).toHaveBeenCalledWith('files/filekey123/variables/local')
    expect(files).toEqual([
      '/tokens/color.tokens.json',
      '/tokens/brand/dnb-light.tokens.json',
      '/tokens/brand/dnb-dark.tokens.json',
      '/tokens/brand/coconut-light.tokens.json',
      '/tokens/brand/coconut-dark.tokens.json',
      '/tokens/brand/dnbcarnegie-light.tokens.json',
      '/tokens/brand/birdhouse-light.tokens.json',
      '/tokens/brand/birdhouse-dark.tokens.json',
    ])
    expect(fs.outputFile).toHaveBeenCalledTimes(8)
    expect(writeFile).not.toHaveBeenCalled()
  })

  it('names the failing collection and mode', async () => {
    const get = vi.fn().mockResolvedValue({
      data: {
        meta: {
          ...meta,
          variableCollections: {
            ...meta.variableCollections,
            'VariableCollectionId:53684:1279': {
              ...meta.variableCollections[
                'VariableCollectionId:53684:1279'
              ],
              modes: [{ modeId: '1:0', name: 'dnb-light' }],
            },
          },
        },
      },
    })

    vi.mocked(createFigmaClient).mockReturnValue({
      client: { get },
    } as unknown as ReturnType<typeof createFigmaClient>)

    await expect(
      extractTokens({ figmaFile: 'filekey123', tokensDir: '/tokens' })
    ).rejects.toThrow(
      'Failed to convert the Figma collection "brand" (mode "dnb-dark")'
    )

    expect(fs.outputFile).not.toHaveBeenCalled()
  })

  it('writes a private raw response before validating it and refuses to overwrite it', async () => {
    vi.mocked(fs.outputFile).mockRestore()
    const data = { meta: {} }
    const get = vi.fn().mockResolvedValue({ data })
    vi.mocked(createFigmaClient).mockReturnValue({
      client: { get },
    } as unknown as ReturnType<typeof createFigmaClient>)

    const tempDir = await fs.mkdtemp(path.join(tmpdir(), 'eufemia-figma-'))
    const rawResponseFile = path.join(tempDir, 'variables-local.json')
    const options = { figmaFile: 'filekey123', rawResponseFile }

    try {
      await expect(extractTokens(options)).rejects.toThrow(
        'The Figma variables response was empty'
      )
      expect(await fs.readJson(rawResponseFile)).toEqual(data)

      get.mockResolvedValue({ data: { meta: null } })
      await expect(extractTokens(options)).rejects.toMatchObject({
        code: 'EEXIST',
      })
      expect(await fs.readJson(rawResponseFile)).toEqual(data)

      if (process.platform !== 'win32') {
        expect((await fs.stat(rawResponseFile)).mode & 0o777).toBe(0o600)
      }
    } finally {
      await fs.remove(tempDir)
    }
  })

  const mockExpressiveFetch = (
    local: FigmaLocalVariables,
    published: Pick<
      FigmaLocalVariables['variables'][string],
      'id' | 'name' | 'variableCollectionId'
    >[]
  ) => {
    const get = vi.fn(async (endpoint: string) => {
      switch (endpoint) {
        case 'files/webFile/variables/local':
          return { data: { meta } }
        case 'files/expressiveFile/variables/local':
          return { data: { meta: local } }
        case 'files/expressiveFile/variables/published':
          return {
            data: {
              meta: {
                variables: Object.fromEntries(
                  published.map((variable, index) => {
                    const subscribed_id = 'VariableID:4:' + index
                    return [subscribed_id, { ...variable, subscribed_id }]
                  })
                ),
              },
            },
          }
        default:
          throw new Error('Unexpected request: ' + endpoint)
      }
    })
    vi.mocked(createFigmaClient).mockReturnValue({
      client: { get },
    } as unknown as ReturnType<typeof createFigmaClient>)
  }

  const withExpressive = {
    figmaFile: 'webFile',
    expressiveFile: 'expressiveFile',
    tokensDir: '/tokens',
  }

  it('matches published colors by stable ID and skips out-of-scope brands and unpublished colors', async () => {
    const hidden = {
      ...expressiveColor,
      id: 'VariableID:3:3',
      hiddenFromPublishing: true,
    }
    const deleted = {
      ...expressiveColor,
      id: 'VariableID:3:4',
      deletedButReferenced: true,
    }
    const draft = { ...expressiveColor, id: 'VariableID:3:5' }
    const dnb = {
      ...hidden,
      id: 'VariableID:3:7',
      name: 'DNB/DNB-new/provisional',
      valuesByMode: { [expressiveModeId]: white },
    }
    mockExpressiveFetch(
      expressiveMeta(expressiveColor, hidden, deleted, draft, dnb),
      [expressiveColor, dnb, meta.variables['VariableID:1:2']]
    )

    const files = await extractTokens(withExpressive)
    const expressiveFile = '/tokens/expressive.tokens.json'
    expect(files).toHaveLength(TOKEN_EXPORTS.length + 1)
    expect(files).toContain(expressiveFile)
    const call = vi
      .mocked(fs.outputFile)
      .mock.calls.find(([file]) => file === expressiveFile)
    expect(JSON.parse(String(call?.[1]))).toEqual({
      sbanken: {
        campaign: {
          'deep-umber': {
            $type: 'color',
            $value: {
              colorSpace: 'srgb',
              components: [1, 1, 1],
              alpha: 0.4,
              hex: '#FFFFFF',
            },
            $extensions: {
              'com.figma.variableId': publishedColorId,
              'com.figma.codeSyntax': expressiveColor.codeSyntax,
              'com.figma.aliasData': {
                targetVariableId: 'VariableID:def/5552:1667',
                targetVariableName: 'dnb/greyscale/0/40',
                targetVariableSetId: 'VariableCollectionId:abc/5552:1080',
                targetVariableSetName: 'colors',
              },
            },
          },
        },
      },
      $extensions: { 'com.figma.modeName': 'Default' },
    })
  })

  it.each([
    [
      'renamed',
      {
        ...expressiveColor,
        name: 'Sbanken/Campaign/expressive/new-name',
        codeSyntax: {},
      },
    ],
    [
      'renamed out of Sbanken',
      { ...expressiveColor, name: 'DNB/expressive/deep-umber' },
    ],
    [
      'renamed into Sbanken',
      expressiveColor,
      { ...expressiveColor, name: 'DNB/expressive/deep-umber' },
    ],
    ['hidden', { ...expressiveColor, hiddenFromPublishing: true }],
    ['deleted', { ...expressiveColor, deletedButReferenced: true }],
    ['missing', undefined],
  ] as const)(
    'writes no exports when a published Expressive color is %s locally',
    async (_, localColor, publishedColor = expressiveColor) => {
      const otherColor = {
        ...expressiveColor,
        id: 'VariableID:3:6',
        name: 'Sbanken/expressive/amber',
        codeSyntax: { WEB: '--expressive-sbanken-amber' },
      }
      mockExpressiveFetch(
        expressiveMeta(otherColor, ...(localColor ? [localColor] : [])),
        [publishedColor, otherColor]
      )

      await expect(extractTokens(withExpressive)).rejects.toThrow(
        'Publish the latest Expressive color changes in Figma before syncing.'
      )
      expect(fs.outputFile).not.toHaveBeenCalled()
    }
  )

  it.each([
    white,
    { type: 'VARIABLE_ALIAS', id: 'VariableID:1:2' },
  ] as const)(
    'writes no exports when an Expressive color does not directly alias Foundation (%j)',
    async (value) => {
      mockExpressiveFetch(
        expressiveMeta({
          ...expressiveColor,
          valuesByMode: { [expressiveModeId]: value },
        }),
        [expressiveColor]
      )

      await expect(extractTokens(withExpressive)).rejects.toThrow(
        'must directly alias a Foundation color'
      )
      expect(fs.outputFile).not.toHaveBeenCalled()
    }
  )

  it('writes no exports when Figma returns no published Sbanken colors', async () => {
    const dnb = {
      ...expressiveColor,
      id: 'VariableID:3:8',
      name: 'DNB/expressive/gold',
      codeSyntax: {},
    }
    mockExpressiveFetch(expressiveMeta(expressiveColor, dnb), [dnb])

    await expect(extractTokens(withExpressive)).rejects.toThrow(
      'has no exportable variables'
    )
    expect(fs.outputFile).not.toHaveBeenCalled()
  })
})

describe('the committed Figma exports', () => {
  const FIGMA_TYPES = {
    color: 'COLOR',
    number: 'FLOAT',
    string: 'STRING',
  } as const

  /**
   * Rebuilds the Figma REST response a committed export was made from, so the
   * converter can be held against files that Figma itself has written.
   */
  const toLocalVariables = (tokens, mode: string) => {
    const collectionId = 'VariableCollectionId:1:1'
    const meta: FigmaLocalVariables = {
      variables: {},
      variableCollections: {
        [collectionId]: {
          id: collectionId,
          name: 'exported',
          modes: [{ modeId: '1:0', name: mode }],
          defaultModeId: '1:0',
          variableIds: [],
        },
      },
    }

    const toValue = (leaf) =>
      leaf.$type === 'color'
        ? {
            r: leaf.$value.components[0],
            g: leaf.$value.components[1],
            b: leaf.$value.components[2],
            a: leaf.$value.alpha,
          }
        : leaf.$value

    const addAliasTarget = (leaf, alias, value = toValue(leaf)) => {
      const targetCollectionId = alias.targetVariableSetId

      meta.variableCollections[targetCollectionId] ??= {
        id: targetCollectionId,
        name: alias.targetVariableSetName,
        modes: [{ modeId: 'target', name: 'target' }],
        defaultModeId: 'target',
        variableIds: [],
      }
      meta.variables[alias.targetVariableId] = {
        id: alias.targetVariableId,
        name: alias.targetVariableName,
        variableCollectionId: targetCollectionId,
        resolvedType: FIGMA_TYPES[leaf.$type],
        valuesByMode: { target: value },
      }
    }

    const walk = (node, figmaPath: string[]) => {
      if (!('$type' in node)) {
        for (const [key, value] of Object.entries(node)) {
          if (key !== '$extensions') {
            walk(value, [...figmaPath, key === '$root' ? '' : key])
          }
        }
        return
      }

      const extensions = node.$extensions
      const id = extensions['com.figma.variableId']
      const alias = extensions['com.figma.aliasData']
      const composed = extensions['com.figma.composedColor']

      const toModeValue = () => {
        if (alias) {
          return { type: 'VARIABLE_ALIAS', id: alias.targetVariableId }
        }
        if (composed) {
          return {
            color: {
              type: 'VARIABLE_ALIAS',
              id: composed.colorArg.alias.targetVariableId,
            },
            opacity: composed.opacityArg.value,
          }
        }
        return toValue(node)
      }

      meta.variableCollections[collectionId].variableIds.push(id)
      meta.variables[id] = {
        id,
        name: figmaPath.filter(Boolean).join('/'),
        variableCollectionId: collectionId,
        resolvedType: FIGMA_TYPES[node.$type],
        valuesByMode: { '1:0': toModeValue() },
        description: node.$description,
        hiddenFromPublishing: extensions['com.figma.hiddenFromPublishing'],
        scopes: extensions['com.figma.scopes'],
        codeSyntax: extensions['com.figma.codeSyntax'],
      }

      if (alias) {
        addAliasTarget(node, alias)
      }
      if (composed) {
        addAliasTarget(node, composed.colorArg.alias, {
          ...toValue(node),
          a: 1,
        })
      }
    }

    walk(tokens, [])

    return meta
  }

  // A newly exported mode has no committed file until the next token sync
  const committedExports = TOKEN_EXPORTS.filter(({ fileName }) =>
    existsSync(
      path.resolve(__dirname, '../../../src/style/themes/figma', fileName)
    )
  )

  it.each(committedExports)(
    'reproduces $fileName',
    ({ fileName, mode }) => {
      const file = path.resolve(
        __dirname,
        '../../../src/style/themes/figma',
        fileName
      )
      const tokens = JSON.parse(readFileSync(file, 'utf-8'))

      expect(
        JSON.stringify(
          convertVariablesToTokens({
            meta: toLocalVariables(tokens, mode),
            collection: 'exported',
            mode,
          }),
          null,
          2
        )
      ).toBe(JSON.stringify(tokens, null, 2))
    }
  )
})
