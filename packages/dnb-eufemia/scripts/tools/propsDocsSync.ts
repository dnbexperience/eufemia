/**
 * Checks that the `*Docs.ts` objects rendered by the portal's PropertiesTable
 * stay in sync with the TypeScript props of the components they document,
 * and that a portal page imports every Docs export.
 *
 * The undocumented-prop check reports props that a component declares in its
 * own directory, or in the directory of its props type, unless they are tagged
 * `@internal` or `@private`. Inherited props, such as spacing and HTML
 * attributes, are documented elsewhere.
 */

import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'
import type { PropertiesTableProps } from '../../src/shared/types'

export type PropsDocsCheck =
  | 'unresolved'
  | 'unknown-prop'
  | 'required-status'
  | 'deprecated-status'
  | 'literal-values'
  | 'unrendered-docs'
  | 'pseudo-key'
  | 'undocumented-prop'

export type PropsDocsFinding = {
  check: PropsDocsCheck
  /** Stable id, e.g. `components/button/ButtonDocs.ts#ButtonProperties.type` */
  id: string
  message: string
}

export type PropsDocsAllowlistEntry = {
  check: PropsDocsCheck
  id: string
  reason: string
}

type DocsExport = {
  file: string
  name: string
  props: PropertiesTableProps
}

type PropInfo = {
  optional: boolean
  deprecated: boolean
  literals: string[]
  openString: boolean
  declarations: ts.Declaration[]
  /** Tagged `@internal` or `@private`, so it is not documented */
  internal: boolean
  /** Typed `never`, such as `onClick?: never`, so it cannot be passed */
  blocked: boolean
}

/**
 * Docs exports whose props type is not named after them, keyed by
 * `file#ExportName` (relative to `src`). The value is a type exported from
 * `path/from/src.ts#TypeName`, or a list of them when the component combines
 * several types.
 */
export const PROPS_TYPE_MAPPINGS: Record<string, string | string[]> = {
  'fragments/drawer-list/DrawerListDocs.ts#DrawerListItem':
    'fragments/drawer-list/types.ts#DrawerListDataArrayObjectStrict',
  'components/accordion/AccordionDocs.ts#AccordionProviderGroupProperties':
    'components/accordion/types.ts#AccordionGroupProps',
  'components/global-status/GlobalStatusDocs.ts#GlobalStatusAdvancedItemProperties':
    'components/global-status/types.ts#GlobalStatusItem',
  'components/global-status/GlobalStatusDocs.ts#GlobalStatusConfigurationObjectProperties':
    'components/global-status/types.ts#GlobalStatusConfigObject',
  'components/input-masked/InputMaskedDocs.ts#InputMaskedMaskOptionsProperties':
    'components/input-masked/InputMaskedUtils.ts#InputMaskedMaskHandlerOptions',
  'components/input-masked/segmented-field/SegmentedFieldDocs.ts#SegmentedFieldInputsProperties':
    'components/input-masked/segmented-field/types.ts#SegmentedFieldItem',
  'components/input-masked/segmented-field/SegmentedFieldDocs.ts#SegmentedFieldSpinButtonProperties':
    'components/input-masked/segmented-field/types.ts#SegmentedFieldSpinButton',
  'components/list/ListDocs.ts#ItemAccordionContentProperties':
    'components/list/ItemContent.tsx#ItemContentProps',
  'components/list/ListDocs.ts#ItemAccordionHeaderProperties':
    'components/list/ItemAccordion.tsx#AccordionHeaderProps',
  'components/number-format/NumberFormatDocs.ts#NumberFormatOrganizationProperties':
    'components/number-format/OrganizationNumber.tsx#NumberFormatOrganizationNumberProps',
  'components/space/SpaceDocs.ts#SpaceGlobalProperties':
    'components/space/types.ts#SpacingProps',
  'components/space/SpaceDocs.ts#SpaceResponsiveContextProperties':
    'components/space/SpaceResponsiveContext.ts#SpaceResponsiveContextValue',
  'components/step-indicator/StepIndicatorDocs.ts#StepIndicatorStepEvents':
    'components/step-indicator/StepIndicator.tsx#StepIndicatorDataItem',
  'components/step-indicator/StepIndicatorDocs.ts#StepIndicatorStepProperties':
    'components/step-indicator/StepIndicator.tsx#StepIndicatorDataItem',
  'components/upload/UploadDocs.ts#AcceptedFileTypeProperties':
    'components/upload/types.ts#UploadAcceptedFileTypeObject',
  'components/upload/UploadDocs.ts#FileItemProperties':
    'components/upload/types.ts#UploadFile',
  'extensions/forms/FieldBlock/FieldBlockDocs.ts#FieldBlockSharedProperties':
    'extensions/forms/FieldBlock/FieldBlock.tsx#SharedFieldBlockProps',
  'extensions/forms/Form/Card/CardDocs.ts#FormCardProperties':
    'components/card/CardInner.tsx#CardProps',
  'extensions/forms/Form/Card/CardDocs.ts#InheritedCardProperties':
    'components/card/CardInner.tsx#CardProps',
  'extensions/forms/Form/DataContext/useSubmitDocs.ts#UseSubmitReturnProperties':
    'extensions/forms/Form/DataContext/useSubmit.ts#UseSubmitReturn',
  'extensions/forms/hooks/DataValueWritePropsDocs.ts#DataValueWritePropsEvents':
    'extensions/forms/types.ts#FieldProps',
  'extensions/forms/hooks/DataValueWritePropsDocs.ts#DataValueWritePropsProperties':
    'extensions/forms/types.ts#FieldProps',
}

// Passed on to the element by every component and documented once for all.
const UNDOCUMENTED_PROPS = new Set(['className', 'style'])

type ResolvedProps = {
  typeId: string
  props: Map<string, PropInfo>
  /** Directories of the props types, which can differ from the Docs file's */
  typeDirs: string[]
}

const TYPE_FLAGS = ts.SymbolFlags.TypeAlias | ts.SymbolFlags.Interface
const VALUE_FLAGS = ts.SymbolFlags.Function | ts.SymbolFlags.Variable

export function collectDocsExports(
  modules: Record<string, Record<string, unknown>>,
  srcDir: string
): DocsExport[] {
  const result: DocsExport[] = []

  for (const [filePath, mod] of Object.entries(modules)) {
    const file = path.relative(srcDir, path.resolve(filePath))

    for (const [name, value] of Object.entries(mod)) {
      if (!value || typeof value !== 'object' || Array.isArray(value)) {
        continue
      }

      const props = Object.fromEntries(
        Object.entries(value).filter(
          ([, entry]) =>
            entry && typeof entry === 'object' && 'doc' in entry
        )
      ) as PropertiesTableProps

      if (Object.keys(props).length > 0) {
        result.push({ file, name, props })
      }
    }
  }

  return result
}

function isLinkKey(key: string) {
  return key.startsWith('[')
}

function createTypeResolver(
  srcDir: string,
  tsconfigPath: string,
  docsDirs: Set<string>,
  mappings: Record<string, string | string[]>
) {
  const config = ts.readConfigFile(tsconfigPath, ts.sys.readFile)
  const { options } = ts.parseJsonConfigFileContent(
    config.config,
    ts.sys,
    path.dirname(tsconfigPath)
  )
  // Only the directories the resolver looks in are needed as roots
  const rootNames = [...docsDirs].flatMap((dir) =>
    fs.existsSync(dir)
      ? fs
          .readdirSync(dir)
          .filter(
            (file) =>
              /\.tsx?$/.test(file) &&
              !/\.(test|spec|stories)\.|Docs\.tsx?$|\.d\.ts$/.test(file)
          )
          .map((file) => path.join(dir, file))
      : []
  )
  const program = ts.createProgram(rootNames, { ...options, noEmit: true })
  const checker = program.getTypeChecker()

  const exportsByDir = new Map<
    string,
    Array<{ name: string; symbol: ts.Symbol; file: string }>
  >()

  for (const sourceFile of program.getSourceFiles()) {
    if (
      sourceFile.isDeclarationFile ||
      !sourceFile.fileName.startsWith(srcDir)
    ) {
      continue
    }

    const moduleSymbol = checker.getSymbolAtLocation(sourceFile)

    if (!moduleSymbol) {
      continue
    }

    const dir = path.dirname(sourceFile.fileName)
    const list = exportsByDir.get(dir) || []

    for (const exported of checker.getExportsOfModule(moduleSymbol)) {
      const symbol =
        exported.flags & ts.SymbolFlags.Alias
          ? checker.getAliasedSymbol(exported)
          : exported
      list.push({ name: exported.name, symbol, file: sourceFile.fileName })
    }

    exportsByDir.set(dir, list)
  }

  function getPropsType(symbol: ts.Symbol) {
    if (symbol.flags & TYPE_FLAGS) {
      return checker.getDeclaredTypeOfSymbol(symbol)
    }

    const declaration = symbol.valueDeclaration

    if (symbol.flags & VALUE_FLAGS && declaration) {
      const parameter = checker
        .getTypeOfSymbolAtLocation(symbol, declaration)
        .getCallSignatures()[0]?.parameters[0]

      if (parameter) {
        return checker.getTypeOfSymbolAtLocation(parameter, declaration)
      }
    }

    return null
  }

  function getPropInfo(symbol: ts.Symbol): PropInfo {
    const info: PropInfo = {
      optional: Boolean(symbol.flags & ts.SymbolFlags.Optional),
      deprecated: symbol
        .getJsDocTags(checker)
        .some((tag) => tag.name === 'deprecated'),
      literals: [],
      openString: false,
      // A copy, so merging union members does not change the compiler's symbol
      declarations: [...(symbol.declarations ?? [])],
      internal: symbol
        .getJsDocTags(checker)
        .some((tag) => tag.name === 'internal' || tag.name === 'private'),
      blocked: (symbol.declarations ?? []).some(
        (declaration) =>
          ts.isPropertySignature(declaration) &&
          declaration.type?.kind === ts.SyntaxKind.NeverKeyword
      ),
    }
    const declaration = symbol.declarations?.[0]

    if (declaration) {
      const type = checker.getTypeOfSymbolAtLocation(symbol, declaration)

      for (const part of type.isUnion() ? type.types : [type]) {
        if (part.isStringLiteral()) {
          info.literals.push(part.value)
        } else if (
          part.flags &
          (ts.TypeFlags.String | ts.TypeFlags.Intersection)
        ) {
          info.openString = true
        }
      }
    }

    return info
  }

  function getProps(type: ts.Type) {
    const parts = type.isUnion() ? type.types : [type]
    const props = new Map<string, PropInfo>()

    for (const part of parts) {
      for (const symbol of checker.getPropertiesOfType(
        checker.getApparentType(part)
      )) {
        const existing = props.get(symbol.name)
        const info = getPropInfo(symbol)

        if (existing) {
          existing.optional ||= info.optional
          existing.declarations.push(
            ...info.declarations.filter(
              (declaration) => !existing.declarations.includes(declaration)
            )
          )
        } else {
          props.set(symbol.name, info)
        }
      }
    }

    // A prop missing from one union member is optional for the consumer
    for (const [name, info] of props) {
      if (
        parts.some(
          (part) =>
            !checker.getPropertyOfType(checker.getApparentType(part), name)
        )
      ) {
        info.optional = true
      }
    }

    return props
  }

  // Combines the props of the types that a Docs export is mapped to.
  function resolveMapping(
    references: string[]
  ): ResolvedProps | { missing: string } {
    const props = new Map<string, PropInfo>()

    for (const reference of references) {
      const [file, typeName] = reference.split('#')
      const candidate = exportsByDir
        .get(path.dirname(path.join(srcDir, file)))
        ?.find((e) => e.name === typeName)
      const type = candidate && getPropsType(candidate.symbol)

      if (!type) {
        return { missing: reference }
      }

      for (const [name, info] of getProps(type)) {
        if (!props.has(name)) {
          props.set(name, info)
        }
      }
    }

    return {
      typeId: references.join(' & '),
      props,
      typeDirs: references.map((reference) =>
        path.dirname(path.join(srcDir, reference.split('#')[0]))
      ),
    }
  }

  /**
   * Finds the props a Docs export describes. Prefers the props parameter of
   * the component itself, then `XAllProps`, `XProps` and `XProperties`.
   */
  function resolve(
    docs: DocsExport
  ): ResolvedProps | { missing: string } | null {
    const mapping = mappings[`${docs.file}#${docs.name}`]

    if (mapping) {
      return resolveMapping([mapping].flat())
    }

    const dir = path.join(srcDir, path.dirname(docs.file))
    const rawBase = docs.name.replace(/(Properties|Props|Events)$/, '')
    const bases = [rawBase]
    const suffixed = rawBase.match(/^(.*?)(Field|Value)$/)

    if (suffixed) {
      bases.push(suffixed[2] + suffixed[1], suffixed[1])
    }

    // e.g. "DateOfBirthSpecificEvents" or "TableEventProperties"
    const variant = rawBase.match(/^(.+?)(Specific|General|Event)$/)

    if (variant) {
      bases.push(variant[1])
    }

    // e.g. "FlexStackProperties" in "StackDocs.ts" or "FormCardProperties"
    // in "Form/Card/CardDocs.ts"
    const docsBase = path.basename(docs.file).replace(/Docs\.tsx?$/, '')

    if (rawBase !== docsBase && rawBase.endsWith(docsBase)) {
      bases.push(docsBase)
    }

    const local = exportsByDir.get(dir) || []
    const parent = exportsByDir.get(path.dirname(dir)) || []
    const fileBase = (file: string) =>
      path.basename(file).replace(/\.tsx?$/, '')

    for (const scope of [local, parent]) {
      for (const base of bases) {
        const component =
          scope.find(
            (e) => e.name === base && e.symbol.flags & VALUE_FLAGS
          ) ||
          scope.find(
            (e) =>
              e.name === 'default' &&
              fileBase(e.file) === base &&
              e.symbol.flags & VALUE_FLAGS
          )
        const candidates = [
          component,
          ...[base + 'AllProps', base + 'Props', base + 'Properties'].map(
            (name) =>
              scope.find(
                (e) => e.name === name && e.symbol.flags & TYPE_FLAGS
              )
          ),
        ]

        for (const candidate of candidates) {
          const type = candidate && getPropsType(candidate.symbol)

          if (type) {
            return {
              typeId: `${candidate.file}#${candidate.name}`,
              props: getProps(type),
              typeDirs: [path.dirname(candidate.file)],
            }
          }
        }
      }
    }

    for (const base of bases) {
      for (const suffix of ['AllProps', 'Props']) {
        const candidate = local.find(
          (e) =>
            e.name.endsWith(base + suffix) && e.symbol.flags & TYPE_FLAGS
        )
        const type = candidate && getPropsType(candidate.symbol)

        if (type) {
          return {
            typeId: `${candidate.file}#${candidate.name}`,
            props: getProps(type),
            typeDirs: [path.dirname(candidate.file)],
          }
        }
      }
    }

    return null
  }

  return { resolve }
}

function quotedLiterals(type: string | string[]) {
  const types = Array.isArray(type) ? type : [type]

  return {
    literals: types
      .filter((t) => /^(["']).*\1$/.test(t))
      .map((t) => t.slice(1, -1)),
    openString: types.includes('string'),
  }
}

export function auditPropsDocs({
  docsExports,
  srcDir,
  tsconfigPath,
  portalSources,
  mappings = PROPS_TYPE_MAPPINGS,
}: {
  docsExports: DocsExport[]
  srcDir: string
  tsconfigPath: string
  /** Contents of the portal MDX/TSX files that may render Docs exports */
  portalSources: string[]
  mappings?: Record<string, string | string[]>
}): PropsDocsFinding[] {
  const findings: PropsDocsFinding[] = []
  const docsDirs = new Set([
    ...docsExports.flatMap((docs) => {
      const dir = path.join(srcDir, path.dirname(docs.file))
      return [dir, path.dirname(dir)]
    }),
    ...Object.values(mappings)
      .flat()
      .map((reference) =>
        path.dirname(path.join(srcDir, reference.split('#')[0]))
      ),
  ])
  const { resolve } = createTypeResolver(
    srcDir,
    tsconfigPath,
    docsDirs,
    mappings
  )

  // The props each Docs file documents, per props type, for the
  // undocumented-prop check. Several exports can document one type, such as
  // `TimeProperties` and `TimeSpecificEvents`.
  const documentedTypes = new Map<
    string,
    {
      docs: DocsExport
      props: Map<string, PropInfo>
      typeDirs: string[]
      keys: Set<string>
      links: Set<string>
    }
  >()
  // The documented declarations per directory, so a prop that is documented
  // once also counts for the other types in the directory that reuse it.
  const documentedInDir = new Map<string, Set<ts.Declaration>>()
  // The documented declarations per export name, such as `Input` for
  // `InputProperties`, for the link rows that name them.
  const documentedByName = new Map<string, Set<ts.Declaration>>()

  for (const key of Object.keys(mappings)) {
    const [file, name] = key.split('#')

    if (
      !docsExports.some((docs) => docs.file === file && docs.name === name)
    ) {
      findings.push({
        check: 'unresolved',
        id: key,
        message: 'The type mapping matches no Docs export.',
      })
    }
  }
  const docsSources = new Map(
    [...new Set(docsExports.map((d) => d.file))].map((file) => [
      file,
      fs.readFileSync(path.join(srcDir, file), 'utf-8'),
    ])
  )

  const isRendered = createRenderedCheck(portalSources, docsSources)

  for (const docs of docsExports) {
    const exportId = `${docs.file}#${docs.name}`
    const add = (check: PropsDocsCheck, key: string, message: string) => {
      findings.push({ check, id: `${exportId}.${key}`, message })
    }

    if (
      !isRendered(`${docs.file.replace(/\.[jt]sx?$/, '')}#${docs.name}`)
    ) {
      findings.push({
        check: 'unrendered-docs',
        id: exportId,
        message: 'Not imported by any portal page.',
      })
    }

    for (const key of Object.keys(docs.props)) {
      if (/\s/.test(key) && !isLinkKey(key)) {
        add(
          'pseudo-key',
          key,
          'Use a link key, e.g. `[Button](/web/components/button/properties)`.'
        )
      }
    }

    const resolved = resolve(docs)

    if (!resolved || 'missing' in resolved) {
      findings.push({
        check: 'unresolved',
        id: exportId,
        message:
          resolved && 'missing' in resolved
            ? `The type mapping names ${resolved.missing}, which is not exported.`
            : 'No matching props type was found, so the documented keys are not checked.',
      })
      continue
    }

    const { props } = resolved
    const dir = path.dirname(docs.file)
    const typeKey = `${docs.file}#${resolved.typeId}`
    const documented = documentedTypes.get(typeKey) ?? {
      docs,
      props,
      typeDirs: resolved.typeDirs,
      keys: new Set<string>(),
      links: new Set<string>(),
    }
    documentedTypes.set(typeKey, documented)

    // The `*Properties` export is the one to document a missing prop in.
    if (
      !/Properties$/.test(documented.docs.name) &&
      /Properties$/.test(docs.name)
    ) {
      documented.docs = docs
    }

    const inDir = documentedInDir.get(dir) ?? new Set<ts.Declaration>()
    documentedInDir.set(dir, inDir)
    const exportBase = docs.name.replace(/(Properties|Props|Events)$/, '')
    const byName =
      documentedByName.get(exportBase) ?? new Set<ts.Declaration>()
    documentedByName.set(exportBase, byName)

    for (const key of Object.keys(docs.props)) {
      const link = key.match(/^\[([^\]]+)\]/)

      if (link) {
        documented.links.add(link[1].replace(/[^A-Za-z0-9]/g, ''))
        continue
      }

      documented.keys.add(key)

      for (const declaration of props.get(key)?.declarations ?? []) {
        inDir.add(declaration)
        byName.add(declaration)
      }
    }

    for (const [key, entry] of Object.entries(docs.props)) {
      if (isLinkKey(key) || /\s/.test(key)) {
        continue
      }

      const prop = props.get(key)

      if (!prop) {
        add(
          'unknown-prop',
          key,
          'Documented, but not accepted by the component.'
        )
        continue
      }

      if (entry.status === 'required' && prop.optional) {
        add(
          'required-status',
          key,
          'Documented as required, but optional in TypeScript.'
        )
      } else if (entry.status === 'optional' && !prop.optional) {
        add(
          'required-status',
          key,
          'Documented as optional, but required in TypeScript.'
        )
      }

      if ((entry.status === 'deprecated') !== prop.deprecated) {
        add(
          'deprecated-status',
          key,
          prop.deprecated
            ? 'Marked @deprecated in TypeScript, but not in the docs.'
            : 'Documented as deprecated, but not marked @deprecated in TypeScript.'
        )
      }

      const documented = quotedLiterals(entry.type)

      if (
        documented.literals.length > 0 &&
        !documented.openString &&
        prop.literals.length > 0 &&
        !prop.openString
      ) {
        const missing = prop.literals.filter(
          (value) => !documented.literals.includes(value)
        )
        const unknown = documented.literals.filter(
          (value) => !prop.literals.includes(value)
        )

        if (missing.length || unknown.length) {
          add(
            'literal-values',
            key,
            [
              missing.length && `Missing in docs: ${missing.join(', ')}.`,
              unknown.length &&
                `Not in TypeScript: ${unknown.join(', ')}.`,
            ]
              .filter(Boolean)
              .join(' ')
          )
        }
      }
    }
  }

  for (const {
    docs,
    props,
    typeDirs,
    keys,
    links,
  } of documentedTypes.values()) {
    const dir = path.dirname(docs.file)
    const ownDirs = new Set([path.join(srcDir, dir), ...typeDirs])
    const inDir = documentedInDir.get(dir)

    for (const [name, info] of props) {
      const isDocumented = (declaration: ts.Declaration) =>
        inDir.has(declaration) ||
        [...links].some((link) =>
          documentedByName.get(link)?.has(declaration)
        )

      if (
        keys.has(name) ||
        name.startsWith('_') ||
        UNDOCUMENTED_PROPS.has(name) ||
        // Props named after a component, such as `Button` on the Provider,
        // pass props on to it and are documented together.
        /^[A-Z]/.test(name) ||
        info.internal ||
        info.blocked ||
        // Only props declared next to the Docs file or the props type, not
        // inherited spacing or HTML attributes.
        !info.declarations.some((declaration) =>
          ownDirs.has(path.dirname(declaration.getSourceFile().fileName))
        ) ||
        info.declarations.some(isDocumented)
      ) {
        continue
      }

      findings.push({
        check: 'undocumented-prop',
        id: `${docs.file}#${docs.name}.${name}`,
        message:
          'Declared by the component, but not documented. Document it, or tag it @internal.',
      })
    }
  }

  return findings
}

/**
 * Returns whether a Docs export, given as `file#Name` without the file
 * extension, counts as rendered: a Portal page imports it from its own
 * module, or another Docs file imports it. The check reads imports only, not
 * whether the page renders the export. A re-export counts when its original
 * does.
 */
// The patterns expect Prettier's import format: single spaces and quotes.
export function createRenderedCheck(
  portalSources: string[],
  docsSources: Map<string, string>
) {
  // `file#Name` of each Docs export that a Portal page imports from its own
  // module, or that another Docs file imports. Two Docs files can have
  // exports with the same name, such as `CardProperties` in CardDocs.ts and
  // ListDocs.ts, so the name alone is not enough.
  const imported = new Set<string>()
  // Re-exports, such as `export { ChatResponseProperties as
  // AiResponseProperties } from '../chat/ChatDocs'`, point to the original.
  const reexports = new Map<string, string>()
  // `export * from '../chat/ChatDocs'`
  const reexportAll = new Map<string, string[]>()
  const resolveModule = (specifier: string, fromFile?: string) => {
    if (specifier.startsWith('@dnb/eufemia/src/')) {
      return path.normalize(specifier.slice('@dnb/eufemia/src/'.length))
    }

    return fromFile && specifier.startsWith('.')
      ? path.join(path.dirname(fromFile), specifier)
      : null
  }
  const addImports = (source: string, fromFile?: string) => {
    const module = fromFile?.replace(/\.[jt]sx?$/, '')

    for (const [, keyword, names, specifier] of source.matchAll(
      /\b(import|export) (?:type )?\{([^}]*)\} from '([^']+)'/g
    )) {
      const target = resolveModule(specifier, fromFile)

      if (!target) {
        continue
      }

      for (const name of names.split(',')) {
        const [original, alias = original] = name.trim().split(/\s+as\s+/)

        if (!original) {
          continue
        }

        if (keyword === 'import') {
          imported.add(`${target}#${original}`)
        } else if (module) {
          reexports.set(`${module}#${alias}`, `${target}#${original}`)
        }
      }
    }

    for (const [, specifier] of source.matchAll(
      /\bexport \* from '([^']+)'/g
    )) {
      const target = resolveModule(specifier, fromFile)

      if (target && module) {
        reexportAll.set(module, [
          ...(reexportAll.get(module) ?? []),
          target,
        ])
      }
    }
  }
  const isRendered = (id: string, seen = new Set<string>()): boolean => {
    if (imported.has(id)) {
      return true
    }

    if (seen.has(id)) {
      return false
    }

    seen.add(id)

    const [module, name] = id.split('#')
    const original = reexports.get(id)

    return (
      (original !== undefined && isRendered(original, seen)) ||
      (reexportAll.get(module) ?? []).some((target) =>
        isRendered(`${target}#${name}`, seen)
      )
    )
  }

  for (const source of portalSources) {
    addImports(source)
  }

  for (const [file, source] of docsSources) {
    addImports(source, file)
  }

  return (id: string) => isRendered(id)
}

/**
 * Returns findings not covered by the allowlist, and allowlist entries that
 * no longer match a finding.
 */
export function applyAllowlist(
  findings: PropsDocsFinding[],
  allowlist: PropsDocsAllowlistEntry[]
) {
  const allowed = new Set(allowlist.map((e) => `${e.check}:${e.id}`))
  const found = new Set(findings.map((f) => `${f.check}:${f.id}`))

  return {
    unexpected: findings.filter((f) => !allowed.has(`${f.check}:${f.id}`)),
    stale: allowlist.filter((e) => !found.has(`${e.check}:${e.id}`)),
  }
}
