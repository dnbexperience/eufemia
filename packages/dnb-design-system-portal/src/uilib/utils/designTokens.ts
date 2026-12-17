import birdhouseLightTokens from '@dnb/eufemia/src/style/themes/figma/brand/birdhouse-light.tokens.json'
import birdhouseDarkTokens from '@dnb/eufemia/src/style/themes/figma/brand/birdhouse-dark.tokens.json'
import carnegieTokens from '@dnb/eufemia/src/style/themes/figma/brand/dnbcarnegie-light.tokens.json'
import coconutLightTokens from '@dnb/eufemia/src/style/themes/figma/brand/coconut-light.tokens.json'
import coconutDarkTokens from '@dnb/eufemia/src/style/themes/figma/brand/coconut-dark.tokens.json'
import uiDarkTokens from '@dnb/eufemia/src/style/themes/figma/brand/dnb-dark.tokens.json'
import sbankenLightTokens from '@dnb/eufemia/src/style/themes/figma/brand/sbanken-light.tokens.json'
import sbankenDarkTokens from '@dnb/eufemia/src/style/themes/figma/brand/sbanken-dark.tokens.json'
import uiLightTokens from '@dnb/eufemia/src/style/themes/figma/brand/dnb-light.tokens.json'
import { formatNumberValue } from '@dnb/eufemia/src/style/themes/figma/tokenValueUtils'

export const tokenNamingPolicy = {
  prefix: '--token-',
  categories: ['color', 'radius'],
  colorSections: ['background', 'text', 'icon', 'stroke', 'decorative'],
  componentSections: ['component-*'],
  givenLabels: [
    'action',
    'neutral',
    'destructive',
    'marketing',
    'selected',
    'info',
    'positive',
    'warning',
    'error',
    'page',
  ],
  disallowedSuffixes: ['-wip'],
} as const

export const tokenSectionOrder = [
  'background',
  'text',
  'icon',
  'stroke',
  'decorative',
  'component',
  'radius',
] as const

export type TokenSectionId = (typeof tokenSectionOrder)[number]
type ThemeName = keyof typeof themeSources
export type TokenModifier =
  | 'hover'
  | 'pressed'
  | 'focus'
  | 'disabled'
  | 'inverse'
  | 'ondark'
  | 'onlight'
  | 'onsubtle'
  | 'subtle'
  | 'bold'
  | 'base'
  | 'muted'
  | 'intense'
  | 'alternative'
  | 'destructive'
  | 'static'

export const tokenModifierOrder: readonly TokenModifier[] = [
  'hover',
  'pressed',
  'focus',
  'disabled',
  'inverse',
  'ondark',
  'onlight',
  'onsubtle',
  'subtle',
  'bold',
  'base',
  'muted',
  'intense',
  'alternative',
  'destructive',
  'static',
]

const tokenModifierSet = new Set<string>(tokenModifierOrder)

type FigmaValue = {
  alpha?: number
  hex?: string
  components?: number[]
}

type FigmaAliasData = {
  targetVariableName?: string
}

type FigmaExtensions = {
  'com.figma.aliasData'?: FigmaAliasData
}

type FigmaTokenLeaf = {
  $type: string
  $value?: FigmaValue | number | string
  $extensions?: FigmaExtensions
}

type FigmaTokenNode = FigmaTokenLeaf | FigmaTokenGroup

type FigmaTokenGroup = {
  [key: string]: FigmaTokenNode
}

export type TokenRow = {
  name: string
  path: string[]
  section: TokenSectionId
  group: string
  modifiers: TokenModifier[]
  references: Partial<Record<ThemeName, string>>
  foundationReferences: Partial<Record<ThemeName, string | null>>
}

export type TokenSectionGroup = {
  id: string
  title: string
  tokens: TokenRow[]
}

export type TokenSection = {
  id: TokenSectionId
  title: string
  tokens: TokenRow[]
  groups: TokenSectionGroup[]
}

type TokenEntry = {
  name: string
  path: string[]
  section: TokenSectionId
  group: string
  modifiers: TokenModifier[]
  reference: string
  foundationReference: string | null
}

// The Markdown generator reads the theme imports from this map.
const themeSources = {
  uiLight: uiLightTokens,
  uiDark: uiDarkTokens,
  sbankenLight: sbankenLightTokens,
  sbankenDark: sbankenDarkTokens,
  carnegie: carnegieTokens,
  birdhouseLight: birdhouseLightTokens,
  birdhouseDark: birdhouseDarkTokens,
  coconutLight: coconutLightTokens,
  coconutDark: coconutDarkTokens,
}

const themeLabels: Record<ThemeName, string> = {
  uiLight: 'DNB Light',
  uiDark: 'DNB Dark',
  sbankenLight: 'Sbanken Light',
  sbankenDark: 'Sbanken Dark',
  carnegie: 'Carnegie',
  birdhouseLight: 'Birdhouse Light',
  birdhouseDark: 'Birdhouse Dark',
  coconutLight: 'Coconut Light',
  coconutDark: 'Coconut Dark',
}

export const collator = new Intl.Collator('en', {
  numeric: true,
  sensitivity: 'base',
})

const radiusSizeOrder: Record<string, number> = {
  '0': 0,
  xs: 1,
  sm: 2,
  md: 3,
  lg: 4,
  xl: 5,
  full: 6,
}

const compareTokens = (
  a: { name: string; section: string },
  b: { name: string; section: string }
) => {
  if (a.section === 'radius' && b.section === 'radius') {
    const aSuffix = a.name.replace('--token-radius-', '')
    const bSuffix = b.name.replace('--token-radius-', '')
    const aOrder = radiusSizeOrder[aSuffix] ?? Infinity
    const bOrder = radiusSizeOrder[bSuffix] ?? Infinity
    return aOrder - bOrder
  }

  return collator.compare(a.name, b.name)
}

const isTokenLeaf = (node: FigmaTokenNode): node is FigmaTokenLeaf => {
  return typeof node === 'object' && node !== null && '$type' in node
}

const formatAlpha = (alpha: number) => {
  return `${parseFloat((alpha * 100).toFixed(2))}%`
}

const formatRgbChannel = (channel: number) => {
  return Math.round(channel * 255)
}

const readTokenReference = (node: FigmaTokenLeaf) => {
  if (node.$type === 'number') {
    return typeof node.$value === 'number'
      ? formatNumberValue(node.$value)
      : 'n/a'
  }

  const value = node.$value as FigmaValue | undefined
  const hex = value?.hex
  const alpha = value?.alpha
  const components = value?.components

  if (
    Array.isArray(components) &&
    components.length === 3 &&
    typeof alpha === 'number' &&
    alpha !== 1
  ) {
    const [red, green, blue] = components.map(formatRgbChannel)
    return `rgba(${red} ${green} ${blue} / ${formatAlpha(alpha)})`
  }

  return hex || 'n/a'
}

const readFoundationReference = (node: FigmaTokenLeaf) => {
  return (
    node.$extensions?.['com.figma.aliasData']?.targetVariableName || null
  )
}

export const humanizeTokenSegment = (value: string) => {
  return value
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

export const extractTokenModifiers = (
  path: readonly string[]
): TokenModifier[] => {
  const seen = new Set<TokenModifier>()
  const ordered: TokenModifier[] = []

  path.forEach((segment) => {
    segment
      .split('-')
      .filter(Boolean)
      .forEach((part) => {
        if (!tokenModifierSet.has(part)) {
          return
        }

        const modifier = part as TokenModifier

        if (!seen.has(modifier)) {
          seen.add(modifier)
          ordered.push(modifier)
        }
      })
  })

  return ordered
}

export const buildThemeTokenEntries = (
  source: FigmaTokenGroup,
  path: string[] = []
): TokenEntry[] => {
  return Object.entries(source).flatMap(([key, value]) => {
    if (key.startsWith('$')) {
      return []
    }

    const nextPath = [...path, key]

    if (isTokenLeaf(value)) {
      const category = nextPath[0]
      if (category === 'font') {
        return []
      }
      const section =
        category === 'radius'
          ? ('radius' as TokenSectionId)
          : (nextPath[1] as TokenSectionId)
      const group =
        category === 'radius' ? 'radius' : nextPath[2] || 'general'
      const name = `${tokenNamingPolicy.prefix}${nextPath.join('-')}`

      return [
        {
          name,
          path: nextPath,
          section,
          group,
          modifiers: extractTokenModifiers(nextPath),
          reference: readTokenReference(value),
          foundationReference: readFoundationReference(value),
        },
      ]
    }

    return buildThemeTokenEntries(value as FigmaTokenGroup, nextPath)
  })
}

export const buildTokenSections = (
  themes: Partial<Record<ThemeName, FigmaTokenGroup>>
): TokenSection[] => {
  const tokenMap = new Map<string, TokenRow>()

  Object.entries(themes).forEach(([name, source]) => {
    const theme = name as ThemeName

    buildThemeTokenEntries(source).forEach((entry) => {
      const existing = tokenMap.get(entry.name)

      if (existing) {
        existing.references[theme] = entry.reference
        existing.foundationReferences[theme] = entry.foundationReference
        return
      }

      tokenMap.set(entry.name, {
        name: entry.name,
        path: entry.path,
        section: entry.section,
        group: entry.group,
        modifiers: entry.modifiers,
        references: { [theme]: entry.reference },
        foundationReferences: { [theme]: entry.foundationReference },
      })
    })
  })

  return tokenSectionOrder.map((sectionId) => {
    const tokens = Array.from(tokenMap.values())
      .filter((token) => token.section === sectionId)
      .sort(compareTokens)

    const groupMap = new Map<string, TokenRow[]>()

    tokens.forEach((token) => {
      const key = token.group
      const groupTokens = groupMap.get(key) || []
      groupTokens.push(token)
      groupMap.set(key, groupTokens)
    })

    return {
      id: sectionId,
      title: humanizeTokenSegment(sectionId),
      tokens,
      groups: Array.from(groupMap.entries())
        .sort(([a], [b]) => collator.compare(a, b))
        .map(([groupId, groupTokens]) => ({
          id: groupId,
          title: humanizeTokenSegment(groupId),
          tokens: groupTokens.sort(compareTokens),
        })),
    }
  })
}

const standardThemes: ThemeName[] = [
  'uiLight',
  'uiDark',
  'sbankenLight',
  'sbankenDark',
  'carnegie',
]

const previewThemes = {
  birdhouse: ['birdhouseLight', 'birdhouseDark'],
  coconut: ['coconutLight', 'coconutDark'],
} satisfies Record<string, ThemeName[]>

function buildTokenCatalog(themes: ThemeName[]) {
  return {
    columns: themes.map((id) => ({ id, label: themeLabels[id] })),
    sections: buildTokenSections(
      Object.fromEntries(
        themes.map((id) => [
          id,
          themeSources[id] as unknown as FigmaTokenGroup,
        ])
      )
    ),
  }
}

const standardCatalog = buildTokenCatalog(standardThemes)
const previewCatalogs: Partial<
  Record<keyof typeof previewThemes, typeof standardCatalog>
> = {}

export function getTokenCatalog(brand?: string) {
  if (brand === 'birdhouse' || brand === 'coconut') {
    return (previewCatalogs[brand] ??= buildTokenCatalog([
      ...standardThemes,
      ...previewThemes[brand],
    ]))
  }

  return standardCatalog
}
