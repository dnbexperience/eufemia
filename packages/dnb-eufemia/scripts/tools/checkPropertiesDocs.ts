/**
 * Check that the *Docs files match the props types they document:
 *
 * - Every prop that a component declares in its own directory is documented
 *   in the matching `*Properties` or `*Events` export, unless it is tagged
 *   `@internal` or `@private`.
 * - Every documented prop exists on the props type.
 *
 * A docs export named `ButtonProperties` or `ButtonEvents` documents the
 * `ButtonProps` or `ButtonAllProps` type in the same directory. Types with
 * another name, such as `FieldStringProps`, are matched by their suffix. Use
 * PROPS_TYPE_OVERRIDES when neither applies.
 *
 * A key set to `undefined` leaves a prop out of the docs on purpose, such as a
 * prop from a spread that the component does not support, so it is neither
 * reported as undocumented nor as stale.
 *
 * Usage: babel-node --extensions .js,.ts,.tsx ./scripts/tools/checkPropertiesDocs
 */

import path from 'path'
import ts from 'typescript'

const PACKAGE_ROOT = path.resolve(__dirname, '../..')

// Passed on to the element by every component and documented once for all.
const UNDOCUMENTED_PROPS = new Set(['className', 'style'])

/**
 * Docs groups whose props type does not follow the naming convention, keyed
 * by the docs file (relative to `src`) and the export name without its
 * `Properties` or `Events` suffix. The value is a type name in the same
 * directory, or `path/from/src.ts#TypeName`, or a list of them when the
 * component combines several types. Use `null` for a group that documents
 * something other than component props.
 */
export const PROPS_TYPE_OVERRIDES: Record<
  string,
  string | string[] | null
> = {
  'components/accordion/AccordionDocs.ts#AccordionProviderGroup':
    'AccordionGroupProps',
  // The return value of useFilter, which has no named type.
  'components/filter/FilterDocs.ts#UseFilter': null,
  'components/flex/StackDocs.ts#FlexStack': 'StackProps',
  'components/global-status/GlobalStatusDocs.ts#GlobalStatusAdvancedItem':
    'GlobalStatusItem',
  'components/global-status/GlobalStatusDocs.ts#GlobalStatusConfigurationObject':
    'GlobalStatusConfigObject',
  'components/icon/IconPrimaryDocs.ts#IconPrimary':
    'components/icon-primary/IconPrimary.tsx#IconPrimaryProps',
  'components/input-masked/InputMaskedDocs.ts#InputMaskedMaskOptions':
    'InputMaskedMaskHandlerOptions',
  'components/input-masked/segmented-field/SegmentedFieldDocs.ts#SegmentedFieldInputs':
    'SegmentedFieldItem',
  'components/input-masked/segmented-field/SegmentedFieldDocs.ts#SegmentedFieldSpinButton':
    'SegmentedFieldSpinButton',
  'components/list/ListDocs.ts#ItemAccordionHeader':
    'AccordionHeaderProps',
  'components/list/ListDocs.ts#ItemAccordionContent': 'ItemContentProps',
  // Documents List.Item.Basic.
  'components/list/ListDocs.ts#ItemContent': 'ItemBasicProps',
  'components/list-format/ListFormatDocs.ts#ListFormat': [
    'ListFormatProps',
    'elements/lists/Ul.tsx#UlAllProps',
    'elements/lists/Ol.tsx#OlAllProps',
  ],
  'components/number-format/NumberFormatDocs.ts#NumberFormatOrganization':
    'NumberFormatOrganizationNumberProps',
  // An internal context. Only the parts for custom markers are documented.
  'components/slider/SliderDocs.ts#SliderContextValue': null,
  'components/space/SpaceDocs.ts#SpaceGlobal': 'SpacingProps',
  'components/space/SpaceDocs.ts#SpaceResponsiveContext':
    'SpaceResponsiveContextValue',
  'components/step-indicator/StepIndicatorDocs.ts#StepIndicatorStep':
    'StepIndicatorDataItem',
  'components/table/TableDocs.ts#TableEvent': 'TableAllProps',
  'components/table/TableDocs.ts#TrEvent': 'TableTrProps',
  'components/table/TableDocs.ts#TdEvent': 'TableTdProps',
  'components/upload/UploadDocs.ts#AcceptedFileType':
    'UploadAcceptedFileTypeObject',
  'components/upload/UploadDocs.ts#FileItem': 'UploadFile',
  'elements/typography/PDocs.ts#Paragraph': 'PProps',
  'elements/typography/IngressDocs.ts#Ingress': 'PProps',
  'elements/typography/LeadDocs.ts#Lead': 'PProps',
  'extensions/forms/FieldBlock/FieldBlockDocs.ts#FieldBlockShared':
    'SharedFieldBlockProps',
  'extensions/forms/hooks/DataValueWritePropsDocs.ts#DataValueWriteProps':
    'extensions/forms/types.ts#FieldProps',
  'extensions/forms/Field/FieldDocs.ts#Field':
    'extensions/forms/types.ts#FieldProps',
  'extensions/forms/Form/Card/CardDocs.ts#FormCard':
    'components/card/CardInner.tsx#CardProps',
  'extensions/forms/Form/Card/CardDocs.ts#InheritedCard':
    'components/card/CardInner.tsx#CardProps',
  'extensions/forms/Form/DataContext/useSubmitDocs.ts#UseSubmitReturn':
    'UseSubmitReturn',
  'extensions/forms/Form/Handler/HandlerDocs.ts#Handler': [
    'FormHandlerProps',
    'extensions/forms/DataContext/Provider/Provider.tsx#DataContextProviderProps',
  ],
  'extensions/forms/Form/Section/SectionDocs.ts#Section': 'LocalProps',
  // Inline object types in FormInfoOverlayProps.
  'extensions/forms/Form/InfoOverlay/InfoOverlayDocs.ts#InfoOverlaySuccess':
    null,
  'extensions/forms/Form/InfoOverlay/InfoOverlayDocs.ts#InfoOverlayError':
    null,
  'extensions/forms/Form/SubmitConfirmation/SubmitConfirmationDocs.ts#SubmitConfirmation':
    'ConfirmProps',
  'extensions/forms/Iterate/AnimatedContainer/AnimatedContainerDocs.ts#AnimatedContainer':
    'extensions/forms/Iterate/EditContainer/EditContainer.tsx#IterateEditContainerAllProps',
  'extensions/forms/Value/ValueDocs.ts#Value':
    'extensions/forms/types.ts#ValueProps',
}

const DOCS_FILE_PATTERN = /Docs\.tsx?$/
const DOCS_EXPORT_PATTERN = /^(.+?)(Properties|Events)$/

type DocsGroup = {
  exports: string
  keys: Map<string, { removed: boolean }>
  // Docs groups named by link rows, such as `FlexContainer` for
  // `[Flex.Container](/uilib/layout/flex/container/properties)`. A link row
  // covers the props that the named group documents, when they are the same
  // declarations, such as the spacing props for `[Space](…)`.
  links: Set<string>
}

export async function findPropertiesDocsProblems({
  tsconfigPath = path.join(PACKAGE_ROOT, 'tsconfig.json'),
  srcDir = path.join(PACKAGE_ROOT, 'src'),
  overrides = PROPS_TYPE_OVERRIDES,
} = {}) {
  const config = ts.getParsedCommandLineOfConfigFile(
    tsconfigPath,
    {},
    { ...ts.sys, onUnRecoverableConfigFileDiagnostic() {} }
  )
  const srcPrefix = srcDir + path.sep
  const rootNames = config.fileNames.filter((file) => {
    const relativeFile = path.relative(srcDir, file)

    return (
      file.startsWith(srcPrefix) &&
      !relativeFile.split(path.sep).includes('__tests__') &&
      !/\.(test|spec|stories)\.[jt]sx?$/.test(relativeFile)
    )
  })
  const program = ts.createProgram(rootNames, config.options)
  const checker = program.getTypeChecker()
  const sourceFiles = program
    .getSourceFiles()
    .filter((file) => file.fileName.startsWith(srcPrefix))

  const typesByDir = new Map<
    string,
    Map<string, ts.DeclarationStatement>
  >()
  for (const file of sourceFiles) {
    if (DOCS_FILE_PATTERN.test(file.fileName)) {
      continue
    }

    const dir = path.dirname(file.fileName)
    const types = typesByDir.get(dir) ?? new Map()
    typesByDir.set(dir, types)

    file.forEachChild((node) => {
      if (
        ts.isTypeAliasDeclaration(node) ||
        ts.isInterfaceDeclaration(node)
      ) {
        types.set(node.name.text, node)
      }
    })
  }

  const problems: string[] = []
  const usedOverrides = new Set<string>()

  // Several groups can document one type, such as `TimeProperties`,
  // `TimeSpecificEvents` and `TimeGeneralEvents`.
  const documentedTypes = new Map<
    string,
    {
      file: string
      dir: string
      // The directories of the docs file and of the documented types, which
      // differ for overrides such as `extensions/forms/types.ts#ValueProps`.
      dirs: Set<string>
      typeName: string
      props: Map<string, ts.Symbol>
      keys: Set<string>
      links: Set<string>
      exports: string[]
    }
  >()
  // The documented declarations of each docs group, for the link rows that
  // name it.
  const declarationsByGroupName = new Map<string, Set<ts.Node>>()

  // A prop is documented once per directory, such as an Accordion prop that
  // Accordion.Group also accepts.
  const documentedDeclarations = new Map<string, Set<ts.Node>>()

  for (const file of sourceFiles) {
    if (!DOCS_FILE_PATTERN.test(file.fileName)) {
      continue
    }

    const dir = path.dirname(file.fileName)
    const relativeFile = path.relative(srcDir, file.fileName)
    const report = (message: string) =>
      problems.push(`${relativeFile}: ${message}`)
    const dirDeclarations =
      documentedDeclarations.get(dir) ?? new Set<ts.Node>()
    documentedDeclarations.set(dir, dirDeclarations)

    for (const [name, group] of await getDocsGroups(file, checker)) {
      const groupDeclarations =
        declarationsByGroupName.get(name) ?? new Set<ts.Node>()
      declarationsByGroupName.set(name, groupDeclarations)

      const overrideKey = `${relativeFile}#${name}`
      let candidates: ts.DeclarationStatement[][]

      if (overrideKey in overrides) {
        usedOverrides.add(overrideKey)
        const override = overrides[overrideKey]

        if (override === null) {
          continue
        }

        const declarations = [override].flat().map((typeReference) => {
          const [typeFile, typeName] = typeReference.includes('#')
            ? typeReference.split('#')
            : [null, typeReference]
          const typeDir = typeFile
            ? path.dirname(path.join(srcDir, typeFile))
            : dir

          return typesByDir.get(typeDir)?.get(typeName)
        })

        if (!declarations.every(Boolean)) {
          report(
            `the override for ${group.exports} names a type that does not exist.`
          )
          continue
        }

        candidates = [declarations]
      } else {
        candidates = findPropsTypes(name, typesByDir.get(dir)).map(
          (declaration) => [declaration]
        )
      }

      if (candidates.length === 0) {
        report(
          `found no ${name}Props type for ${group.exports}. Name the props type ${name}Props, or add it to PROPS_TYPE_OVERRIDES in scripts/tools/checkPropertiesDocs.ts.`
        )
        continue
      }

      const checked = candidates
        .map((declarations) => {
          const props = new Map<string, ts.Symbol>()
          for (const declaration of declarations) {
            getProps(
              checker.getDeclaredTypeOfSymbol(
                checker.getSymbolAtLocation(declaration.name)
              ),
              checker,
              props
            )
          }
          const stale = [...group.keys]
            .filter(([key, { removed }]) => !removed && !props.has(key))
            .map(([key]) => key)

          return { declarations, props, stale }
        })
        // The type that matches most of the docs is the one they document.
        .sort((a, b) => a.stale.length - b.stale.length)[0]

      const typeName = checked.declarations
        .map((declaration) => declaration.name.text)
        .join(' and ')

      for (const key of checked.stale) {
        report(
          `"${key}" is documented in ${group.exports}, but ${typeName} has no such prop. Remove it, or set it to undefined when it comes from a spread.`
        )
      }

      const typeKey = `${relativeFile}#${typeName}`
      const documented = documentedTypes.get(typeKey) ?? {
        file: relativeFile,
        dir,
        dirs: new Set([
          dir,
          ...checked.declarations.map((declaration) =>
            path.dirname(declaration.getSourceFile().fileName)
          ),
        ]),
        typeName,
        props: checked.props,
        keys: new Set<string>(),
        links: new Set<string>(),
        exports: [],
      }
      documentedTypes.set(typeKey, documented)
      documented.exports.push(group.exports)
      for (const link of group.links) {
        documented.links.add(link)
      }

      for (const key of group.keys.keys()) {
        documented.keys.add(key)

        for (const declaration of checked.props.get(key)?.declarations ??
          []) {
          dirDeclarations.add(declaration)
          groupDeclarations.add(declaration)
        }
      }
    }
  }

  for (const {
    file,
    dir,
    dirs,
    typeName,
    props,
    keys,
    links,
    exports,
  } of documentedTypes.values()) {
    const dirDeclarations = documentedDeclarations.get(dir)

    for (const [key, symbol] of props) {
      if (
        keys.has(key) ||
        key.startsWith('_') ||
        UNDOCUMENTED_PROPS.has(key) ||
        // Props named after a component, such as `Button` on the Provider,
        // pass props on to it and are documented together.
        /^[A-Z]/.test(key) ||
        symbol.declarations?.some((declaration) =>
          [...links].some((link) =>
            declarationsByGroupName.get(link)?.has(declaration)
          )
        ) ||
        !isDeclaredIn(symbol, dirs) ||
        isInternal(symbol) ||
        isBlocked(symbol) ||
        symbol.declarations?.some((declaration) =>
          dirDeclarations.has(declaration)
        )
      ) {
        continue
      }

      problems.push(
        `${file}: "${key}" in ${typeName} is not documented in ${exports.join(' or ')}. Document it, tag it @internal, or set it to undefined in the docs.`
      )
    }
  }

  for (const key of Object.keys(overrides)) {
    if (!usedOverrides.has(key)) {
      problems.push(
        `PROPS_TYPE_OVERRIDES: "${key}" matches no docs export.`
      )
    }
  }

  return problems.sort()
}

// Groups the `*Properties` and `*Events` exports declared in the file by their
// name, such as `Button` for `ButtonProperties` and `ButtonEvents`. The module
// is loaded, so computed docs, such as spreads of picked props, are read as
// they are.
async function getDocsGroups(
  file: ts.SourceFile,
  checker: ts.TypeChecker
) {
  const docsModule: Record<string, unknown> = await import(file.fileName)
  const groups = new Map<string, DocsGroup & { names: string[] }>()
  const moduleSymbol = checker.getSymbolAtLocation(file)
  const ownExports = (
    moduleSymbol ? checker.getExportsOfModule(moduleSymbol) : []
  ).filter((symbol) =>
    // Such as `export const X = {}` or `const X = {}; export { X }`.
    (symbol.flags & ts.SymbolFlags.Alias
      ? checker.getAliasedSymbol(symbol)
      : symbol
    ).declarations?.some(
      (declaration) =>
        ts.isVariableDeclaration(declaration) &&
        declaration.getSourceFile() === file
    )
  )

  for (const { name: exportName } of ownExports) {
    const match = exportName.match(DOCS_EXPORT_PATTERN)
    const value = docsModule[exportName]

    if (!match || !value || typeof value !== 'object') {
      continue
    }

    const group = groups.get(match[1]) ?? {
      exports: '',
      keys: new Map(),
      links: new Set(),
      names: [],
    }
    groups.set(match[1], group)
    group.names.push(exportName)

    for (const [key, entry] of Object.entries(value)) {
      const link = key.match(/^\[([^\]]+)\]/)

      if (link) {
        group.links.add(link[1].replace(/[^A-Za-z0-9]/g, ''))
      } else if (!/\s/.test(key)) {
        // Rows with spaces are not props, such as `Card properties`.
        group.keys.set(key, { removed: entry === undefined })
      }
    }
  }

  for (const group of groups.values()) {
    group.exports = group.names.join(' or ')
  }

  return groups
}

function findPropsTypes(
  name: string,
  types: Map<string, ts.DeclarationStatement> | undefined
) {
  if (!types) {
    return []
  }

  const names = [name]

  // `TimeGeneralEvents` and `TimeSpecificEvents` document `TimeProps`.
  const part = name.match(/^(.+)(General|Specific)$/)
  if (part) {
    names.push(part[1])
  }

  // `SliderFieldProperties` documents `FieldSliderProps`, and
  // `CurrencyValueProperties` documents `ValueCurrencyProps`.
  const kind = name.match(/^(.+)(Field|Value)$/)
  if (kind) {
    names.push(`${kind[2]}${kind[1]}`)
  }

  for (const typeBase of names) {
    const exact = [`${typeBase}AllProps`, `${typeBase}Props`]
      .map((typeName) => types.get(typeName))
      .filter(Boolean)

    if (exact.length > 0) {
      return exact
    }
  }

  // Such as `FieldStringProps` for `StringProperties`.
  return [...types]
    .filter(([typeName]) =>
      names.some(
        (typeBase) =>
          typeName.endsWith(`${typeBase}Props`) ||
          typeName.endsWith(`${typeBase}AllProps`)
      )
    )
    .map(([, declaration]) => declaration)
}

function getProps(
  type: ts.Type,
  checker: ts.TypeChecker,
  props = new Map<string, ts.Symbol>()
) {
  if (type.isUnion()) {
    for (const member of type.types) {
      getProps(member, checker, props)
    }

    return props
  }

  for (const symbol of checker.getPropertiesOfType(type)) {
    if (!props.has(symbol.name)) {
      props.set(symbol.name, symbol)
    }
  }

  return props
}

function isDeclaredIn(symbol: ts.Symbol, dirs: Set<string>) {
  return (symbol.declarations ?? []).some((declaration) =>
    dirs.has(path.dirname(declaration.getSourceFile().fileName))
  )
}

function isInternal(symbol: ts.Symbol) {
  return (symbol.declarations ?? []).some((declaration) =>
    ts
      .getJSDocTags(declaration)
      .some((tag) => ['internal', 'private'].includes(tag.tagName.text))
  )
}

// Such as `onClick?: never`, which stops a prop from being passed.
function isBlocked(symbol: ts.Symbol) {
  return (symbol.declarations ?? []).some(
    (declaration) =>
      ts.isPropertySignature(declaration) &&
      declaration.type?.kind === ts.SyntaxKind.NeverKeyword
  )
}

if (require.main === module) {
  findPropertiesDocsProblems().then(
    (problems) => {
      if (problems.length > 0) {
        console.error(
          `\n${problems.length} problem(s) where the *Docs files and the props types are out of sync:`
        )
        for (const problem of problems) {
          console.error(`  - ${problem}`)
        }
        process.exitCode = 1
      } else {
        console.log('The *Docs files match the props types.')
      }
    },
    (error) => {
      console.error(error)
      process.exitCode = 1
    }
  )
}
