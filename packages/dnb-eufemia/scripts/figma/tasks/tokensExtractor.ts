/**
 * Figma Task handlers
 *
 * Fetches the design token variables from Figma and writes them as
 * W3C Design Token (DTCG) JSON files – the same format the Figma UI
 * produces with "Export Modes". The files are consumed by
 * `scripts/prebuild/tasks/makePropertiesFile.ts`.
 */

import fs from 'fs-extra'
import path from 'path'
import { log } from '../../lib'
import {
  expressiveNamespace,
  expressiveStylePaths,
  expressiveTokenFileName,
} from '../expressiveColors'
import { createFigmaClient } from '../helpers/figmaClient'

try {
  process.loadEnvFile()
} catch {
  // .env is optional — CI provides env vars directly
}

/**
 * Figma REST API types for `GET /v1/files/:file_key/variables/local`.
 * Only the fields we rely on are declared.
 */
type FigmaVariableAlias = {
  type: 'VARIABLE_ALIAS'
  id: string
}

type FigmaColorValue = {
  r: number
  g: number
  b: number
  a?: number
}

/** Returned when a color is composed from an aliased color and opacity */
type FigmaComposedColor = {
  color: FigmaColorValue | FigmaVariableAlias
  /** A percentage from 0 to 100 */
  opacity: number | FigmaVariableAlias
}

type FigmaVariableValue =
  | boolean
  | number
  | string
  | FigmaColorValue
  | FigmaComposedColor
  | FigmaVariableAlias

type FigmaVariable = {
  id: string
  name: string
  variableCollectionId: string
  resolvedType: 'BOOLEAN' | 'FLOAT' | 'STRING' | 'COLOR'
  valuesByMode: Record<string, FigmaVariableValue>
  description?: string
  hiddenFromPublishing?: boolean
  deletedButReferenced?: boolean
  scopes?: string[]
  codeSyntax?: Record<string, string>
}

type FigmaPublishedVariable = Pick<
  FigmaVariable,
  'id' | 'name' | 'variableCollectionId'
>

type FigmaVariableCollection = {
  id: string
  name: string
  modes: Array<{ modeId: string; name: string }>
  defaultModeId: string
  variableIds: string[]
}

export type FigmaLocalVariables = {
  variables: Record<string, FigmaVariable>
  variableCollections: Record<string, FigmaVariableCollection>
}

type TokenType = 'color' | 'number' | 'string'

type TokenValue = {
  colorSpace: 'srgb'
  components: [number, number, number]
  alpha: number
  hex: string
}

type TokenAliasData = {
  targetVariableId: string
  targetVariableName: string
  targetVariableSetId: string
  targetVariableSetName: string
}

type TokenExtensions = {
  'com.figma.variableId': string
  'com.figma.hiddenFromPublishing'?: true
  'com.figma.scopes'?: string[]
  'com.figma.codeSyntax'?: Record<string, string>
  'com.figma.type'?: TokenType
  'com.figma.aliasData'?: TokenAliasData
  'com.figma.composedColor'?: {
    colorArg: { type: 'alias'; alias: TokenAliasData }
    opacityArg: { type: 'number'; value: number }
  }
}

type TokenLeaf = {
  $type: TokenType
  $value: TokenValue | number | string
  $description?: string
  $extensions: TokenExtensions
}

type TokenGroup = {
  [key: string]: TokenLeaf | TokenGroup
}

type TokenModeExtensions = { 'com.figma.modeName': string }

export type TokenExport = {
  [key: string]: TokenLeaf | TokenGroup | TokenModeExtensions
}

/** A second collection is also named "brand", so the one we export is pinned by id */
const BRAND_COLLECTION_ID = 'VariableCollectionId:53684:1279'

/**
 * Which Figma collection and mode ends up in which file, relative to
 * `src/style/themes/figma`. Every mode of these collections has to be listed,
 * so a mode added in Figma cannot pass unnoticed.
 */
export const TOKEN_EXPORTS: ReadonlyArray<{
  collection: string
  collectionId?: string
  mode: string
  fileName: string
}> = [
  { collection: 'colors', mode: 'color', fileName: 'color.tokens.json' },
  {
    collection: 'brand',
    collectionId: BRAND_COLLECTION_ID,
    mode: 'dnb-light',
    fileName: 'brand/dnb-light.tokens.json',
  },
  {
    collection: 'brand',
    collectionId: BRAND_COLLECTION_ID,
    mode: 'dnb-dark',
    fileName: 'brand/dnb-dark.tokens.json',
  },
  // These Figma modes now feed Coconut. Legacy Sbanken exports are frozen.
  // @deprecated Transitional "coconut" brand, removed later.
  {
    collection: 'brand',
    collectionId: BRAND_COLLECTION_ID,
    mode: 'sbanken-light',
    fileName: 'brand/coconut-light.tokens.json',
  },
  // @deprecated Transitional "coconut" brand, removed later.
  {
    collection: 'brand',
    collectionId: BRAND_COLLECTION_ID,
    mode: 'sbanken-dark',
    fileName: 'brand/coconut-dark.tokens.json',
  },
  {
    collection: 'brand',
    collectionId: BRAND_COLLECTION_ID,
    mode: 'dnbcarnegie-light',
    fileName: 'brand/dnbcarnegie-light.tokens.json',
  },
  {
    collection: 'brand',
    collectionId: BRAND_COLLECTION_ID,
    // Export the new Eiendom identity independently of the legacy theme.
    mode: 'dnbeiendom-light',
    fileName: 'brand/birdhouse-light.tokens.json',
  },
  {
    collection: 'brand',
    collectionId: BRAND_COLLECTION_ID,
    mode: 'dnbeiendom-dark',
    fileName: 'brand/birdhouse-dark.tokens.json',
  },
]

const TOKEN_TYPES: Record<
  FigmaVariable['resolvedType'],
  TokenType | undefined
> = {
  COLOR: 'color',
  FLOAT: 'number',
  STRING: 'string',
  BOOLEAN: undefined,
}

/** An alias may point to another alias, but never in an endless chain. */
const MAX_ALIAS_DEPTH = 10

const isAlias = (value: unknown): value is FigmaVariableAlias =>
  typeof value === 'object' &&
  value !== null &&
  (value as FigmaVariableAlias).type === 'VARIABLE_ALIAS'

/** Figma returns this when a color is an aliased color combined with an opacity */
const isComposedColor = (value: unknown): value is FigmaComposedColor =>
  typeof value === 'object' && value !== null && 'color' in value

const isLeaf = (node: TokenLeaf | TokenGroup): node is TokenLeaf =>
  '$type' in node

const isFiniteNumber = (value: unknown) =>
  typeof value === 'number' && Number.isFinite(value)

const toHex = ({ r, g, b }: FigmaColorValue) =>
  '#' +
  [r, g, b]
    .map((channel) =>
      Math.round(Math.max(0, Math.min(1, channel)) * 255)
        .toString(16)
        .padStart(2, '0')
    )
    .join('')
    .toUpperCase()

const toTokenValue = (
  variable: FigmaVariable,
  value: FigmaVariableValue
): TokenLeaf['$value'] => {
  if (variable.resolvedType === 'COLOR') {
    const color = value as FigmaColorValue
    const alpha = color?.a ?? 1

    if (![color?.r, color?.g, color?.b, alpha].every(isFiniteNumber)) {
      throw new Error(
        `The Figma variable "${variable.name}" has a color value that is not plain sRGB components`
      )
    }

    return {
      colorSpace: 'srgb',
      components: [color.r, color.g, color.b],
      alpha,
      hex: toHex(color),
    }
  }

  return value as number | string
}

const findCollection = (
  { variableCollections }: FigmaLocalVariables,
  name: string,
  collectionId?: string
) => {
  const collections = Object.values(variableCollections).filter(
    (collection) =>
      collectionId
        ? collection.id === collectionId
        : collection.name === name
  )

  if (collections.length !== 1) {
    throw new Error(
      `Expected exactly one Figma variable collection named "${name}"${
        collectionId ? ` with the id "${collectionId}"` : ''
      }, found ${collections.length}`
    )
  }

  return collections[0]
}

const findModeId = (collection: FigmaVariableCollection, name: string) => {
  const mode = collection.modes.find((mode) => mode.name === name)

  if (!mode) {
    throw new Error(
      `The Figma variable collection "${collection.name}" has no mode named "${name}", only: ${collection.modes
        .map((mode) => mode.name)
        .join(', ')}`
    )
  }

  return mode.modeId
}

/**
 * A mode added in Figma would otherwise go unnoticed, because nothing outside
 * of Figma shows that it exists. The modes we do ask for are verified by
 * `findModeId`, which fails when one of them is gone.
 */
export const warnAboutSkippedModes = (meta: FigmaLocalVariables) => {
  const collections = TOKEN_EXPORTS.filter(
    ({ collection }, index) =>
      TOKEN_EXPORTS.findIndex((item) => item.collection === collection) ===
      index
  )

  for (const { collection: collectionName, collectionId } of collections) {
    const exported = TOKEN_EXPORTS.filter(
      ({ collection }) => collection === collectionName
    ).map(({ mode }) => mode)

    const skipped = findCollection(meta, collectionName, collectionId)
      .modes.map((mode) => mode.name)
      .filter((name) => !exported.includes(name))

    if (skipped.length) {
      const message = `The variable collection "${collectionName}" has modes that are not exported: ${skipped.join(
        ', '
      )}. Add them to TOKEN_EXPORTS, and to the token files in makePropertiesFile.ts once a theme uses them.`

      log.warn(`> Figma: ${message}`)

      // Add warning to the GitHub Actions run's annotations
      if (process.env.GITHUB_ACTIONS === 'true') {
        process.stdout.write(`::warning::${message}\n`)
      }
    }
  }
}

/**
 * Figma exports the value an alias points to, not the alias itself,
 * so the chain has to be followed until it ends in a concrete value.
 */
const resolveValue = (
  meta: FigmaLocalVariables,
  value: FigmaVariableValue,
  modeId: string
): FigmaVariableValue => {
  let resolved = value

  for (let depth = 0; isAlias(resolved); depth++) {
    if (depth >= MAX_ALIAS_DEPTH) {
      throw new Error(
        `Could not resolve the Figma variable alias "${resolved.id}" within ${MAX_ALIAS_DEPTH} steps`
      )
    }

    const target = meta.variables[resolved.id]

    if (!target) {
      throw new Error(
        `The Figma variable alias "${resolved.id}" points to a variable that is not part of the response`
      )
    }

    const collection =
      meta.variableCollections[target.variableCollectionId]
    // The target collection rarely shares mode ids, so fall back to its default mode
    const targetModeId =
      collection?.modes.some((mode) => mode.modeId === modeId) === true
        ? modeId
        : collection?.defaultModeId

    resolved = target.valuesByMode[targetModeId]

    if (resolved === undefined) {
      throw new Error(
        `The Figma variable "${target.name}" has no value for mode "${targetModeId}"`
      )
    }
  }

  if (isComposedColor(resolved)) {
    const color = resolveValue(
      meta,
      resolved.color,
      modeId
    ) as FigmaColorValue
    const opacity = resolveValue(meta, resolved.opacity, modeId) as number

    // Figma stores color channels as 32-bit floats
    return { ...color, a: Math.fround(opacity / 100) }
  }

  return resolved
}

const makeAliasData = (
  meta: FigmaLocalVariables,
  alias: FigmaVariableAlias
) => {
  const target = meta.variables[alias.id]

  if (!target) {
    throw new Error(
      `The Figma variable alias "${alias.id}" points to a variable that is not part of the response`
    )
  }

  const collection = meta.variableCollections[target.variableCollectionId]

  if (!collection) {
    throw new Error(
      `The Figma variable "${target.name}" belongs to the unknown collection "${target.variableCollectionId}"`
    )
  }

  return {
    targetVariableId: alias.id,
    targetVariableName: target.name,
    targetVariableSetId: collection.id,
    targetVariableSetName: collection.name,
  }
}

const makeTokenLeaf = (
  meta: FigmaLocalVariables,
  variable: FigmaVariable,
  modeId: string
): TokenLeaf => {
  const $type = TOKEN_TYPES[variable.resolvedType]

  if (!$type) {
    throw new Error(
      `The Figma variable "${variable.name}" has the unsupported type "${variable.resolvedType}"`
    )
  }

  const value = variable.valuesByMode[modeId]

  if (value === undefined) {
    throw new Error(
      `The Figma variable "${variable.name}" has no value for mode "${modeId}"`
    )
  }

  const $extensions: TokenExtensions = {
    'com.figma.variableId': variable.id,
  }

  if (variable.hiddenFromPublishing) {
    $extensions['com.figma.hiddenFromPublishing'] = true
  }
  if (variable.scopes?.length) {
    $extensions['com.figma.scopes'] = variable.scopes
  }
  if (Object.keys(variable.codeSyntax ?? {}).length) {
    $extensions['com.figma.codeSyntax'] = variable.codeSyntax
  }
  if ($type === 'string') {
    // DTCG has no string type, so Figma keeps the original type here
    $extensions['com.figma.type'] = $type
  }
  if (isAlias(value)) {
    $extensions['com.figma.aliasData'] = makeAliasData(meta, value)
  }
  // Only this composition has been seen in Figma exports
  if (
    isComposedColor(value) &&
    isAlias(value.color) &&
    typeof value.opacity === 'number'
  ) {
    $extensions['com.figma.composedColor'] = {
      colorArg: { type: 'alias', alias: makeAliasData(meta, value.color) },
      opacityArg: { type: 'number', value: value.opacity },
    }
  }

  return {
    $type,
    $value: toTokenValue(variable, resolveValue(meta, value, modeId)),
    ...(variable.description
      ? { $description: variable.description }
      : {}),
    $extensions,
  }
}

/** `color/background/action` becomes a nested group with the leaf at the end */
const addTokenLeaf = (
  tokens: TokenGroup,
  figmaPath: string[],
  leaf: TokenLeaf
) => {
  let group = tokens

  for (const name of figmaPath.slice(0, -1)) {
    const existing = group[name]

    if (existing === undefined) {
      group[name] = Object.create(null)
    } else if (isLeaf(existing)) {
      // A variable can share its name with a group, then it becomes the group root
      group[name] = Object.assign(Object.create(null), { $root: existing })
    }

    group = group[name] as TokenGroup
  }

  const name = figmaPath[figmaPath.length - 1]
  const existing = group[name]

  if (existing === undefined) {
    group[name] = leaf
  } else if (isLeaf(existing)) {
    throw new Error(
      `Two Figma variables share the name "${figmaPath.join('/')}": ${
        existing.$extensions['com.figma.variableId']
      } and ${leaf.$extensions['com.figma.variableId']}`
    )
  } else {
    existing.$root = leaf
  }
}

const nameCollator = new Intl.Collator('en', { numeric: true })

/** Compares variable names path segment by path segment, with numbers in numeric order */
const compareVariableNames = (a: string, b: string) => {
  const aSegments = a.split('/')
  const bSegments = b.split('/')

  for (let i = 0; i < Math.min(aSegments.length, bSegments.length); i++) {
    const result = nameCollator.compare(aSegments[i], bSegments[i])

    if (result !== 0) {
      return result
    }
  }

  return aSegments.length - bSegments.length
}

/**
 * Converts one mode of one Figma variable collection into the
 * DTCG structure used by the committed `*.tokens.json` files.
 */
export const convertVariablesToTokens = ({
  meta,
  collection: collectionName,
  collectionId,
  mode: modeName,
}: {
  meta: FigmaLocalVariables
  collection: string
  collectionId?: string
  mode: string
}): TokenExport => {
  const collection = findCollection(meta, collectionName, collectionId)
  const modeId = findModeId(collection, modeName)

  return convertCollectionToTokens(
    meta,
    collection,
    modeId,
    (variable) => {
      const webCodeSyntax = variable.codeSyntax?.WEB
      const expectedCodeSyntax = `--token-${variable.name.replaceAll('/', '-')}`

      if (
        /^(color|radius)\//.test(variable.name) &&
        webCodeSyntax &&
        webCodeSyntax !== expectedCodeSyntax
      ) {
        throw new Error(
          `The Figma variable "${variable.name}" must use WEB code syntax "${expectedCodeSyntax}", but has "${webCodeSyntax}"`
        )
      }

      return variable.name.split('/')
    }
  )
}

const convertCollectionToTokens = (
  meta: FigmaLocalVariables,
  collection: FigmaVariableCollection,
  modeId: string,
  getPath: (variable: FigmaVariable) => string[] | undefined,
  { includeDescriptions = true } = {}
): TokenExport => {
  const tokens: TokenGroup = Object.create(null)

  // Sort by name, so the generated files do not change when variables are reordered in Figma
  const variables = collection.variableIds
    .map((variableId) => meta.variables[variableId])
    // A deleted variable keeps its name, and can collide with the one that replaced it
    .filter((variable) => variable && !variable.deletedButReferenced)
    .sort((a, b) => compareVariableNames(a.name, b.name))

  for (const variable of variables) {
    const figmaPath = getPath(variable)
    if (figmaPath) {
      const leaf = makeTokenLeaf(meta, variable, modeId)
      if (!includeDescriptions) {
        delete leaf.$description
      }
      addTokenLeaf(tokens, figmaPath, leaf)
    }
  }

  if (Object.keys(tokens).length === 0) {
    throw new Error(
      `The Figma variable collection "${collection.name}" has no exportable variables`
    )
  }

  const mode = collection.modes.find((mode) => mode.modeId === modeId)

  return {
    ...tokens,
    $extensions: { 'com.figma.modeName': mode?.name ?? modeId },
  }
}

const isKebabCase = (name: string) =>
  /^[a-z]/.test(name) &&
  name.split('-').every((part) => /^[a-z0-9]+$/.test(part))

const normalizeExpressiveGroup = (name: string) =>
  name.toLowerCase().replaceAll(' ', '-')

const isSupportedExpressiveColor = (name: string) =>
  Object.hasOwn(
    expressiveStylePaths,
    normalizeExpressiveGroup(name.split('/')[0] ?? '')
  )

export const convertExpressiveColors = (
  meta: FigmaLocalVariables,
  published: readonly FigmaPublishedVariable[]
): TokenExport => {
  const collection = findCollection(meta, 'Expressive colors')
  const [mode] = collection.modes
  if (
    collection.modes.length !== 1 ||
    mode.modeId !== collection.defaultModeId
  ) {
    throw new Error('Expressive colors must have a single Figma mode')
  }

  const localIds = new Set(collection.variableIds)
  const variableIds = published
    .filter(
      ({ variableCollectionId }) => variableCollectionId === collection.id
    )
    .filter(({ id, name }) => {
      const local = meta.variables[id]
      return (
        isSupportedExpressiveColor(name) ||
        (local && isSupportedExpressiveColor(local.name))
      )
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'en'))
    .map(({ id, name }) => {
      const local = meta.variables[id]
      if (
        !local ||
        !localIds.has(id) ||
        local.name !== name ||
        local.variableCollectionId !== collection.id ||
        local.hiddenFromPublishing ||
        local.deletedButReferenced
      ) {
        throw new Error(
          `The published Expressive color "${name}" differs from the main file. Publish the latest Expressive color changes in Figma before syncing.`
        )
      }

      return id
    })

  const { modeId } = mode
  const foundation = findCollection(meta, 'colors')
  const cssNames = new Set<string>()

  return convertCollectionToTokens(
    meta,
    { ...collection, variableIds },
    modeId,
    (variable) => {
      const parts = variable.name.split('/')
      const namespace = parts.slice(0, -2).map(normalizeExpressiveGroup)
      const colorName = parts.at(-1) ?? ''
      if (
        (namespace.length !== 1 && namespace.length !== 2) ||
        !namespace.every(isKebabCase) ||
        parts.at(-2) !== expressiveNamespace ||
        !isKebabCase(colorName)
      ) {
        throw new Error(
          `Invalid Expressive color name "${variable.name}". Expected Brand[/Program]/expressive/color-name.`
        )
      }

      const alias = variable.valuesByMode[modeId]
      const target = isAlias(alias) ? meta.variables[alias.id] : undefined
      if (
        variable.resolvedType !== 'COLOR' ||
        target?.resolvedType !== 'COLOR' ||
        target.deletedButReferenced ||
        target.variableCollectionId !== foundation.id
      ) {
        throw new Error(
          `The Expressive color "${variable.name}" must directly alias a Foundation color`
        )
      }

      const value = target.valuesByMode[foundation.defaultModeId]
      if (isAlias(value) || isComposedColor(value)) {
        throw new Error(
          `The Expressive color "${variable.name}" must alias a plain Foundation color`
        )
      }

      const figmaPath = [...namespace, colorName]
      const cssName = `--${expressiveNamespace}-${figmaPath.join('-')}`
      if (cssNames.has(cssName)) {
        throw new Error(`Multiple Expressive colors map to "${cssName}"`)
      }
      cssNames.add(cssName)

      const webCodeSyntax = variable.codeSyntax?.WEB
      if (webCodeSyntax && webCodeSyntax !== cssName) {
        throw new Error(
          `The Figma variable "${variable.name}" must use WEB code syntax "${cssName}"`
        )
      }

      return figmaPath
    },
    { includeDescriptions: false }
  )
}

const fetchLocalVariables = async (
  { client }: ReturnType<typeof createFigmaClient>,
  figmaFile: string,
  rawResponseFile?: string
) => {
  const { data } = await client.get<{ meta: FigmaLocalVariables }>(
    `files/${encodeURIComponent(figmaFile)}/variables/local`
  )

  // Written before validation, so a failing response can still be inspected
  if (rawResponseFile) {
    await fs.writeFile(rawResponseFile, JSON.stringify(data, null, 2), {
      flag: 'wx',
      mode: 0o600,
    })

    log.info(
      `> Figma: Wrote the raw variables response to ${rawResponseFile}`
    )
  }

  if (!data?.meta?.variables || !data?.meta?.variableCollections) {
    throw new Error('The Figma variables response was empty')
  }

  return data.meta
}

const fetchPublishedVariables = async (
  { client }: ReturnType<typeof createFigmaClient>,
  figmaFile: string
) => {
  const { data } = await client.get<{
    meta: { variables: Record<string, FigmaPublishedVariable> }
  }>(`files/${figmaFile}/variables/published`)

  if (!data?.meta?.variables) {
    throw new Error('The published Figma variables response was empty')
  }

  return Object.values(data.meta.variables)
}

/**
 * Writes every configured collection mode to disk and
 * returns the files that were written.
 */
export const extractTokens = async ({
  figmaFile,
  expressiveFile,
  tokensDir = path.resolve(__dirname, '../../../src/style/themes/figma'),
  rawResponseFile = process.env.FIGMA_RAW_RESPONSE_FILE,
}: {
  figmaFile?: string
  expressiveFile?: string
  tokensDir?: string
  rawResponseFile?: string
} = {}) => {
  if (!figmaFile) {
    throw new Error(
      'No Figma tokens file defined. Set the "FIGMA_TOKENS_FILE" environment variable.'
    )
  }

  for (const [name, key] of [
    ['FIGMA_TOKENS_FILE', figmaFile],
    ['FIGMA_EXPRESSIVE_FILE', expressiveFile],
  ]) {
    // Figma file keys are alphanumeric; reject anything else so it cannot alter the request path
    if (key && !/^[A-Za-z0-9]+$/.test(key)) {
      throw new Error(
        `Invalid Figma file key in "${name}". Expected an alphanumeric key.`
      )
    }
  }

  const figma = createFigmaClient({
    personalAccessToken: process.env.FIGMA_TOKEN,
  })
  const meta = await fetchLocalVariables(figma, figmaFile, rawResponseFile)

  warnAboutSkippedModes(meta)

  const exports = TOKEN_EXPORTS.map(
    ({ collection, collectionId, mode, fileName }) => {
      let tokens: TokenExport

      try {
        tokens = convertVariablesToTokens({
          meta,
          collection,
          collectionId,
          mode,
        })
      } catch (e) {
        throw new Error(
          `Failed to convert the Figma collection "${collection}" (mode "${mode}") into ${fileName}`,
          { cause: e }
        )
      }

      return {
        file: path.resolve(tokensDir, fileName),
        fileName,
        content: JSON.stringify(tokens, null, 2),
      }
    }
  )

  if (expressiveFile) {
    const [expressiveMeta, published] = await Promise.all([
      expressiveFile === figmaFile
        ? meta
        : fetchLocalVariables(figma, expressiveFile),
      fetchPublishedVariables(figma, expressiveFile),
    ])
    const tokens = convertExpressiveColors(expressiveMeta, published)
    exports.push({
      file: path.resolve(tokensDir, expressiveTokenFileName),
      fileName: expressiveTokenFileName,
      content: JSON.stringify(tokens, null, 2),
    })
  }

  for (const { file, fileName, content } of exports) {
    await fs.outputFile(file, content)

    log.info(`> Figma: Wrote design tokens to ${fileName}`)
  }

  return exports.map(({ file }) => file)
}
