import path from 'path'
import { RuleTester } from 'eslint'
import rule from '../rules/sync-docs-jsdoc'

const ruleExports = rule as typeof rule & {
  extractDocsFromFile: (
    filePath: string
  ) => Map<string, { doc: string; defaultValue: string | null }>
  extractJsdocText: (commentValue: string) => string
  extractJsdocTags: (commentValue: string) => string[]
  splitDefaultFromDoc: (fullText: string) => {
    docText: string
    defaultValue: string | null
  }
}

const fixturesDir = path.resolve(__dirname, 'fixtures/sync-docs-jsdoc')

const tester = new RuleTester({
  languageOptions: {
    parser: require('@typescript-eslint/parser'),
    ecmaVersion: 2022,
    sourceType: 'module',
  },
})

tester.run('sync-docs-jsdoc', rule, {
  valid: [
    // ── JSDoc matches the doc string ──
    {
      code: `
        export type BasicProps = {
          /** Content of the component. */
          content?: string
        }
      `,
      filename: path.join(fixturesDir, 'basic/types.ts'),
    },

    // ── Multiple matching properties ──
    {
      code: `
        export type BasicProps = {
          /** Content of the component. */
          content?: string

          /** Label for the component. */
          label?: string

          /** The size of the component. Defaults to \`medium\`. */
          size?: 'small' | 'medium' | 'large'
        }
      `,
      filename: path.join(fixturesDir, 'basic/types.ts'),
    },

    // ── Property not in the Docs file — no error ──
    {
      code: `
        export type BasicProps = {
          /** Some internal thing. */
          internalProp?: boolean
        }
      `,
      filename: path.join(fixturesDir, 'basic/types.ts'),
    },

    // ── No JSDoc on a documented property (requireJsdoc default false) ──
    {
      code: `
        export type BasicProps = {
          content?: string
        }
      `,
      filename: path.join(fixturesDir, 'basic/types.ts'),
    },

    // ── requireJsdoc: true — inline type literals outside a named type are not reported ──
    {
      code: `
        function isSupported(child: unknown) {
          return isValidElement<{ content?: string }>(child)
        }
      `,
      filename: path.join(fixturesDir, 'basic/types.ts'),
      options: [{ requireJsdoc: true }],
    },

    // ── requireJsdoc: true — nested object types are not reported ──
    {
      code: `
        export type BasicProps = {
          /** Label for the component. */
          label?: { content?: string }
          renderer?: Partial<{ content?: string }>
        }
      `,
      filename: path.join(fixturesDir, 'basic/types.ts'),
      options: [{ requireJsdoc: true }],
    },

    // ── requireJsdoc: true — types that are not component props (event
    // params, internal helpers) are not reported ──
    {
      code: `
        type BasicChangeParams = { content?: string }
        type InternalState = { label: string }
      `,
      filename: path.join(fixturesDir, 'basic/types.ts'),
      options: [{ requireJsdoc: true }],
    },

    // ── requireJsdoc: true — other *Props types in the directory that do not
    // name the component (e.g. render or icon props) are not reported ──
    {
      code: `
        type BasicRenderProps = { content?: string }
        type ErrorIconProps = { label?: string }
      `,
      filename: path.join(fixturesDir, 'basic/types.ts'),
      options: [{ requireJsdoc: true }],
    },

    // ── An internal prop that only shares its name with a documented prop
    // is not compared with the docs ──
    {
      code: `
        type HelperProps = {
          /** @internal Set by a parent component. */
          content?: string
        }
        export type BasicProps = {
          /** Content of the component. */
          content?: string
          element?: ComponentType<{
            /** @internal Set by the component. */
            label?: string
          }>
        }
      `,
      filename: path.join(fixturesDir, 'basic/types.ts'),
      options: [{ requireJsdoc: true }],
    },

    // ── A helper type in a file with several export groups is not compared
    // with the component docs ──
    {
      code: `
        export type FilterPanelHeaderProps = {
          /** The heading of the panel header. */
          children?: string
        }
      `,
      filename: path.join(fixturesDir, 'sub-prefix/FilterPanel.tsx'),
      options: [{ requireJsdoc: true }],
    },

    // ── An inline type in a file with several export groups, such as an event
    // payload, is not compared with the component docs ──
    {
      code: `
        function onChange(event: {
          /** The newly selected label. */
          label: string
        }) {}
      `,
      filename: path.join(fixturesDir, 'sub-prefix/FilterGroup.tsx'),
    },

    // ── requireJsdoc: true — undefined-typed properties are not reported ──
    {
      code: `
        export type BasicProps =
          | {
              /** Content of the component. */
              content: string
            }
          | { content?: undefined }
      `,
      filename: path.join(fixturesDir, 'basic/types.ts'),
      options: [{ requireJsdoc: true }],
    },

    // ── requireJsdoc: true — never-typed properties are not reported ──
    {
      code: `
        export type BasicProps =
          | {
              /** Content of the component. */
              content: string
            }
          | { content?: never }
      `,
      filename: path.join(fixturesDir, 'basic/types.ts'),
      options: [{ requireJsdoc: true }],
    },

    // ── No Docs file in the directory — no error ──
    {
      code: `
        export type SomeProps = {
          /** Anything goes. */
          content?: string
        }
      `,
      filename: path.join(fixturesDir, 'no-docs/types.ts'),
    },

    // ── File is a *Docs file itself — skipped ──
    {
      code: `
        export type Something = {
          /** Wrong text. */
          content?: string
        }
      `,
      filename: path.join(fixturesDir, 'basic/BasicDocs.ts'),
    },

    // ── Test file — skipped ──
    {
      code: `
        export type TestProps = {
          /** Wrong text. */
          content?: string
        }
      `,
      filename: path.join(fixturesDir, 'basic/Basic.test.ts'),
    },

    // ── JSDoc with @deprecated tag and matching description ──
    {
      code: `
        export type BasicProps = {
          /**
           * Content of the component.
           * @deprecated Use newProp instead.
           */
          content?: string
        }
      `,
      filename: path.join(fixturesDir, 'basic/types.ts'),
    },

    // ── JSDoc with matching Default: line ──
    {
      code: `
        export type BasicProps = {
          /**
           * Use \`false\` to disable alternating row background colors.
           * Default: \`true\`
           */
          zebra?: boolean
        }
      `,
      filename: path.join(fixturesDir, 'basic/types.ts'),
    },

    // ── Multi-export: matching docs from both exports ──
    {
      code: `
        export type MultiProps = {
          /** The current value. */
          value?: string

          /** Called when the value changes. */
          onChange?: () => void
        }
      `,
      filename: path.join(fixturesDir, 'multi-export/types.ts'),
    },

    // ── String-key property with matching JSDoc ──
    {
      code: `
        export type StringKeysProps = {
          /** Accessible label for the component. */
          'aria-label'?: string
        }
      `,
      filename: path.join(fixturesDir, 'string-keys/types.ts'),
    },

    // ── Interface (not just type alias) with matching JSDoc ──
    {
      code: `
        export interface BasicInterface {
          /** Content of the component. */
          content?: string
        }
      `,
      filename: path.join(fixturesDir, 'basic/types.ts'),
    },

    // ── Compound sub-component: matches only its own export group ──
    {
      code: `
        export type CompoundSortButtonProps = {
          /** Sort options for the dropdown. */
          data?: Array<unknown>

          /** Called when a sort option is selected. */
          onChange?: () => void
        }
      `,
      filename: path.join(fixturesDir, 'compound/CompoundSortButton.tsx'),
    },

    // ── Compound sub-component: onChange from Search group is not matched ──
    {
      code: `
        export type CompoundSearchProps = {
          /** Label for the search input. */
          label?: string

          /** Called when the search value changes. */
          onChange?: () => void
        }
      `,
      filename: path.join(fixturesDir, 'compound/CompoundSearch.tsx'),
    },

    // ── Source name without the docs prefix matches its own export group ──
    {
      code: `
        export type ItemCenterProps = {
          /** Font size of the center content. */
          fontSize?: string
        }
      `,
      filename: path.join(fixturesDir, 'cross-prefix/ItemCenter.tsx'),
    },

    // ── Multiple types in one file resolve via their enclosing type name ──
    {
      code: `
        export type WidgetRootProps = {
          /** Root children content. */
          children?: React.ReactNode
        }

        export type WidgetButtonProps = {
          /** Button label content. */
          children?: React.ReactNode
        }
      `,
      filename: path.join(fixturesDir, 'multi-type/types.ts'),
    },

    // ── A source file matching no docs group is left untouched ──
    {
      code: `
        export type OrphanProps = {
          /** Some hand-written description that matches no docs group. */
          children?: React.ReactNode
        }
      `,
      filename: path.join(fixturesDir, 'multi-type/Orphan.tsx'),
    },

    // ── In a directory with several docs files, a source file with no name
    // match has no source of truth and is left untouched ──
    {
      code: `
        export type GammaProps = {
          /** Hand-written font size that matches no docs file. */
          fontSize?: string
        }
      `,
      filename: path.join(fixturesDir, 'multi-file/Gamma.tsx'),
    },

    // ── A docs entry that refers to a shared object, such as
    // `element: elementProperty`, is read from where it is declared ──
    {
      code: `
        export type AlphaProps = {
          /** Shared element doc. */
          element?: string
          /** Local shared doc. */
          local?: string
        }
      `,
      filename: path.join(fixturesDir, 'shared-entry/Alpha.tsx'),
      options: [{ requireJsdoc: true }],
    },
  ],

  invalid: [
    // ── Mismatched JSDoc — single property ──
    {
      code: `
        export type BasicProps = {
          /** Wrong description. */
          content?: string
        }
      `,
      output: `
        export type BasicProps = {
          /**
           * Content of the component.
           */
          content?: string
        }
      `,
      filename: path.join(fixturesDir, 'basic/types.ts'),
      errors: [
        {
          messageId: 'mismatchedJsdoc',
          data: {
            docsFile: 'BasicDocs.ts',
            expected: 'Content of the component.',
          },
        },
      ],
    },

    // ── Mismatched JSDoc — multiple properties ──
    {
      code: `
        export type BasicProps = {
          /** Wrong content doc. */
          content?: string

          /** Wrong label doc. */
          label?: string
        }
      `,
      output: `
        export type BasicProps = {
          /**
           * Content of the component.
           */
          content?: string

          /**
           * Label for the component.
           */
          label?: string
        }
      `,
      filename: path.join(fixturesDir, 'basic/types.ts'),
      errors: [
        {
          messageId: 'mismatchedJsdoc',
          data: {
            docsFile: 'BasicDocs.ts',
            expected: 'Content of the component.',
          },
        },
        {
          messageId: 'mismatchedJsdoc',
          data: {
            docsFile: 'BasicDocs.ts',
            expected: 'Label for the component.',
          },
        },
      ],
    },

    // ── Multi-line JSDoc that doesn't match ──
    {
      code: `
        export type BasicProps = {
          /**
           * Old multi-line description.
           */
          content?: string
        }
      `,
      output: `
        export type BasicProps = {
          /**
           * Content of the component.
           */
          content?: string
        }
      `,
      filename: path.join(fixturesDir, 'basic/types.ts'),
      errors: [{ messageId: 'mismatchedJsdoc' }],
    },

    // ── Multi-export docs: event description mismatch ──
    {
      code: `
        export type MultiProps = {
          /** Wrong event description. */
          onChange?: () => void
        }
      `,
      output: `
        export type MultiProps = {
          /**
           * Called when the value changes.
           */
          onChange?: () => void
        }
      `,
      filename: path.join(fixturesDir, 'multi-export/types.ts'),
      errors: [
        {
          messageId: 'mismatchedJsdoc',
          data: {
            docsFile: 'MultiDocs.ts',
            expected: 'Called when the value changes.',
          },
        },
      ],
    },

    // ── String-key property mismatch ──
    {
      code: `
        export type StringKeysProps = {
          /** Wrong label. */
          'aria-label'?: string
        }
      `,
      output: `
        export type StringKeysProps = {
          /**
           * Accessible label for the component.
           */
          'aria-label'?: string
        }
      `,
      filename: path.join(fixturesDir, 'string-keys/types.ts'),
      errors: [
        {
          messageId: 'mismatchedJsdoc',
          data: {
            docsFile: 'StringKeysDocs.ts',
            expected: 'Accessible label for the component.',
          },
        },
      ],
    },

    // ── Interface property mismatch ──
    {
      code: `
        export interface BasicInterface {
          /** Old description. */
          label?: string
        }
      `,
      output: `
        export interface BasicInterface {
          /**
           * Label for the component.
           */
          label?: string
        }
      `,
      filename: path.join(fixturesDir, 'basic/types.ts'),
      errors: [{ messageId: 'mismatchedJsdoc' }],
    },

    // ── requireJsdoc: true — missing JSDoc reported ──
    {
      code: `
        export type BasicProps = {
          content?: string
        }
      `,
      output: `
        export type BasicProps = {
          /**
           * Content of the component.
           */
          content?: string
        }
      `,
      filename: path.join(fixturesDir, 'basic/types.ts'),
      options: [{ requireJsdoc: true }],
      errors: [
        {
          messageId: 'missingJsdoc',
          data: {
            docsFile: 'BasicDocs.ts',
            expected: 'Content of the component.',
          },
        },
      ],
    },

    // ── requireJsdoc: true — a sub-component uses its own export group, not a
    // longer group sharing its prefix (e.g. Panel vs. PanelButton) ──
    {
      code: `
        export type FilterPanelProps = {
          children?: string
        }
      `,
      output: `
        export type FilterPanelProps = {
          /**
           * Filters rendered inside the panel.
           */
          children?: string
        }
      `,
      filename: path.join(fixturesDir, 'sub-prefix/FilterPanel.tsx'),
      options: [{ requireJsdoc: true }],
      errors: [
        {
          messageId: 'missingJsdoc',
          data: {
            docsFile: 'FilterDocs.ts',
            expected: 'Filters rendered inside the panel.',
          },
        },
      ],
    },

    // ── requireJsdoc: true — a second type in the same file resolves to its
    // own export group (e.g. FilterToolbarActionsProps → ToolbarActions) ──
    {
      code: `
        export type FilterToolbarProps = {
          /** Toolbar content. */
          children?: string
        }
        export type FilterToolbarActionsProps = {
          children?: string
        }
      `,
      output: `
        export type FilterToolbarProps = {
          /** Toolbar content. */
          children?: string
        }
        export type FilterToolbarActionsProps = {
          /**
           * Action buttons.
           */
          children?: string
        }
      `,
      filename: path.join(fixturesDir, 'sub-prefix/FilterToolbar.tsx'),
      options: [{ requireJsdoc: true }],
      errors: [
        {
          messageId: 'missingJsdoc',
          data: { docsFile: 'FilterDocs.ts', expected: 'Action buttons.' },
        },
      ],
    },

    // ── requireJsdoc: true — the events group belongs to the sub-component
    // (e.g. TdEventProperties for FilterTd) ──
    {
      code: `
        export type FilterTdProps = {
          onClick?: () => void
        }
      `,
      output: `
        export type FilterTdProps = {
          /**
           * Called when the cell is clicked.
           */
          onClick?: () => void
        }
      `,
      filename: path.join(fixturesDir, 'sub-prefix/FilterTd.tsx'),
      options: [{ requireJsdoc: true }],
      errors: [{ messageId: 'missingJsdoc' }],
    },

    // ── An inline props type of a component in such a file is still checked ──
    {
      code: `
        export default function FilterGroup(props: {
          /** Outdated label text. */
          label?: string
        }) {}
      `,
      output: `
        export default function FilterGroup(props: {
          /**
           * Label of the group.
           */
          label?: string
        }) {}
      `,
      filename: path.join(fixturesDir, 'sub-prefix/FilterGroup.tsx'),
      errors: [{ messageId: 'mismatchedJsdoc' }],
    },

    // ── A source file named after a full export group, e.g. "FilterGroup.tsx"
    // with "FilterGroupProperties", uses that group ──
    {
      code: `
        export type FilterGroupProps = {
          /** Outdated label text. */
          label?: string
        }
      `,
      output: `
        export type FilterGroupProps = {
          /**
           * Label of the group.
           */
          label?: string
        }
      `,
      filename: path.join(fixturesDir, 'sub-prefix/FilterGroup.tsx'),
      errors: [
        {
          messageId: 'mismatchedJsdoc',
          data: {
            docsFile: 'FilterDocs.ts',
            expected: 'Label of the group.',
          },
        },
      ],
    },

    // ── requireJsdoc: true — members on one line get the JSDoc on a new line ──
    {
      code: `
        export type BasicProps = { internalProp?: boolean; content?: string }
      `,
      output: `
        export type BasicProps = { internalProp?: boolean; 
        /**
         * Content of the component.
         */
        content?: string }
      `,
      filename: path.join(fixturesDir, 'basic/types.ts'),
      options: [{ requireJsdoc: true }],
      errors: [{ messageId: 'missingJsdoc' }],
    },

    // ── requireJsdoc: true — missing JSDoc on multiple properties ──
    {
      code: `
        export type BasicProps = {
          content?: string
          label?: string
        }
      `,
      output: `
        export type BasicProps = {
          /**
           * Content of the component.
           */
          content?: string
          /**
           * Label for the component.
           */
          label?: string
        }
      `,
      filename: path.join(fixturesDir, 'basic/types.ts'),
      options: [{ requireJsdoc: true }],
      errors: [
        { messageId: 'missingJsdoc' },
        { messageId: 'missingJsdoc' },
      ],
    },

    // ── Mismatch with backtick content in doc string ──
    {
      code: `
        export type BasicProps = {
          /** Wrong size doc. */
          size?: 'small' | 'medium' | 'large'
        }
      `,
      output: `
        export type BasicProps = {
          /**
           * The size of the component. Defaults to \`medium\`.
           */
          size?: 'small' | 'medium' | 'large'
        }
      `,
      filename: path.join(fixturesDir, 'basic/types.ts'),
      errors: [{ messageId: 'mismatchedJsdoc' }],
    },

    // ── Only the documented property is flagged, others are ignored ──
    {
      code: `
        export type BasicProps = {
          /** Wrong content doc. */
          content?: string

          /** Internal undocumented prop. */
          internalProp?: boolean
        }
      `,
      output: `
        export type BasicProps = {
          /**
           * Content of the component.
           */
          content?: string

          /** Internal undocumented prop. */
          internalProp?: boolean
        }
      `,
      filename: path.join(fixturesDir, 'basic/types.ts'),
      errors: [{ messageId: 'mismatchedJsdoc' }],
    },

    // ── Mismatched description with @deprecated tag — preserves tag ──
    {
      code: `
        export type BasicProps = {
          /**
           * Wrong description here.
           * @deprecated Use newProp instead.
           */
          content?: string
        }
      `,
      output: `
        export type BasicProps = {
          /**
           * Content of the component.
           * @deprecated Use newProp instead.
           */
          content?: string
        }
      `,
      filename: path.join(fixturesDir, 'basic/types.ts'),
      errors: [
        {
          messageId: 'mismatchedJsdoc',
          data: {
            docsFile: 'BasicDocs.ts',
            expected: 'Content of the component.',
          },
        },
      ],
    },

    // ── Mismatched description with multiple tags — preserves all tags ──
    {
      code: `
        export type BasicProps = {
          /**
           * Old wrong text.
           * @internal
           * @deprecated Will be removed.
           */
          content?: string
        }
      `,
      output: `
        export type BasicProps = {
          /**
           * Content of the component.
           * @internal
           * @deprecated Will be removed.
           */
          content?: string
        }
      `,
      filename: path.join(fixturesDir, 'basic/types.ts'),
      errors: [{ messageId: 'mismatchedJsdoc' }],
    },

    // ── Only @deprecated tag, no description — adds description before tag ──
    {
      code: `
        export type BasicProps = {
          /** @deprecated Use newProp instead. */
          content?: string
        }
      `,
      output: `
        export type BasicProps = {
          /**
           * Content of the component.
           * @deprecated Use newProp instead.
           */
          content?: string
        }
      `,
      filename: path.join(fixturesDir, 'basic/types.ts'),
      errors: [{ messageId: 'mismatchedJsdoc' }],
    },

    // ── Missing Default: line when docs has defaultValue ──
    {
      code: `
        export type BasicProps = {
          /** Use \`false\` to disable alternating row background colors. */
          zebra?: boolean
        }
      `,
      output: `
        export type BasicProps = {
          /**
           * Use \`false\` to disable alternating row background colors.
           * Default: \`true\`
           */
          zebra?: boolean
        }
      `,
      filename: path.join(fixturesDir, 'basic/types.ts'),
      errors: [{ messageId: 'mismatchedJsdoc' }],
    },

    // ── Wrong Default: value ──
    {
      code: `
        export type BasicProps = {
          /**
           * Use \`false\` to disable alternating row background colors.
           * Default: \`false\`
           */
          zebra?: boolean
        }
      `,
      output: `
        export type BasicProps = {
          /**
           * Use \`false\` to disable alternating row background colors.
           * Default: \`true\`
           */
          zebra?: boolean
        }
      `,
      filename: path.join(fixturesDir, 'basic/types.ts'),
      errors: [{ messageId: 'mismatchedJsdoc' }],
    },

    // ── Wrong doc text but correct Default: line ──
    {
      code: `
        export type BasicProps = {
          /**
           * Wrong description.
           * Default: \`true\`
           */
          zebra?: boolean
        }
      `,
      output: `
        export type BasicProps = {
          /**
           * Use \`false\` to disable alternating row background colors.
           * Default: \`true\`
           */
          zebra?: boolean
        }
      `,
      filename: path.join(fixturesDir, 'basic/types.ts'),
      errors: [{ messageId: 'mismatchedJsdoc' }],
    },

    // ── requireJsdoc with defaultValue — includes Default: line ──
    {
      code: `
        export type BasicProps = {
          zebra?: boolean
        }
      `,
      output: `
        export type BasicProps = {
          /**
           * Use \`false\` to disable alternating row background colors.
           * Default: \`true\`
           */
          zebra?: boolean
        }
      `,
      filename: path.join(fixturesDir, 'basic/types.ts'),
      options: [{ requireJsdoc: true }],
      errors: [{ messageId: 'missingJsdoc' }],
    },

    // ── Compound sub-component: wrong onChange doc uses SortButton group ──
    {
      code: `
        export type CompoundSortButtonProps = {
          /** Wrong description for onChange. */
          onChange?: () => void
        }
      `,
      output: `
        export type CompoundSortButtonProps = {
          /**
           * Called when a sort option is selected.
           */
          onChange?: () => void
        }
      `,
      filename: path.join(fixturesDir, 'compound/CompoundSortButton.tsx'),
      errors: [
        {
          messageId: 'mismatchedJsdoc',
          data: {
            docsFile: 'CompoundDocs.ts',
            expected: 'Called when a sort option is selected.',
          },
        },
      ],
    },

    // ── Source name without the docs prefix is fixed from its own group ──
    {
      code: `
        export type ItemCenterProps = {
          /** Font size of the start content. */
          fontSize?: string
        }
      `,
      output: `
        export type ItemCenterProps = {
          /**
           * Font size of the center content.
           */
          fontSize?: string
        }
      `,
      filename: path.join(fixturesDir, 'cross-prefix/ItemCenter.tsx'),
      errors: [
        {
          messageId: 'mismatchedJsdoc',
          data: {
            docsFile: 'GroupDocs.ts',
            expected: 'Font size of the center content.',
          },
        },
      ],
    },

    // ── Wrong group via shared property name is fixed by enclosing type ──
    {
      code: `
        export type WidgetButtonProps = {
          /** Root children content. */
          children?: React.ReactNode
        }
      `,
      output: `
        export type WidgetButtonProps = {
          /**
           * Button label content.
           */
          children?: React.ReactNode
        }
      `,
      filename: path.join(fixturesDir, 'multi-type/types.ts'),
      errors: [
        {
          messageId: 'mismatchedJsdoc',
          data: {
            docsFile: 'WidgetDocs.ts',
            expected: 'Button label content.',
          },
        },
      ],
    },

    // ── A name-matched source file syncs from its own docs file even when
    // the directory has several docs files ──
    {
      code: `
        export type AlphaProps = {
          /** Outdated alpha font size. */
          fontSize?: string
        }
      `,
      output: `
        export type AlphaProps = {
          /**
           * Font size of the alpha content.
           */
          fontSize?: string
        }
      `,
      filename: path.join(fixturesDir, 'multi-file/Alpha.tsx'),
      errors: [
        {
          messageId: 'mismatchedJsdoc',
          data: {
            docsFile: 'AlphaDocs.ts',
            expected: 'Font size of the alpha content.',
          },
        },
      ],
    },

    // ── A shared docs entry is compared with its own text, not with a
    // same-named entry in another docs file of the directory ──
    {
      code: `
        export type AlphaProps = {
          /** Beta element doc. */
          element?: string
        }
      `,
      output: `
        export type AlphaProps = {
          /**
           * Shared element doc.
           */
          element?: string
        }
      `,
      filename: path.join(fixturesDir, 'shared-entry/Alpha.tsx'),
      errors: [
        {
          messageId: 'mismatchedJsdoc',
          data: {
            docsFile: 'AlphaDocs.ts',
            expected: 'Shared element doc.',
          },
        },
      ],
    },

    // ── The fallback for a type without a matching export group only uses
    // the docs file that matches the source file name ──
    {
      code: `
        export type AlphaOwnProps = {
          fontSize?: string
        }
      `,
      output: `
        export type AlphaOwnProps = {
          /**
           * Font size of the alpha content.
           */
          fontSize?: string
        }
      `,
      filename: path.join(fixturesDir, 'multi-file/Alpha.tsx'),
      options: [{ requireJsdoc: true }],
      errors: [
        {
          messageId: 'missingJsdoc',
          data: {
            docsFile: 'AlphaDocs.ts',
            expected: 'Font size of the alpha content.',
          },
        },
      ],
    },
  ],
})

// ── Unit tests for extractDocsFromFile ──

describe('extractDocsFromFile', () => {
  const { extractDocsFromFile } = ruleExports

  it('reads shared entries only from files with Docs in the name', () => {
    const docs = extractDocsFromFile(
      path.join(fixturesDir, 'shared-entry/AlphaDocs.ts')
    )

    expect(docs.get('element')).toEqual({
      doc: 'Shared element doc.',
      defaultValue: null,
    })
    expect(docs.get('local')).toEqual({
      doc: 'Local shared doc.',
      defaultValue: null,
    })
    // Declared with `satisfies`
    expect(docs.get('size')).toEqual({
      doc: 'Shared size doc.',
      defaultValue: null,
    })
    // Imported from notShared.ts, which the CI ESLint cache does not hash
    expect(docs.has('other')).toBe(false)
  })

  it('extracts doc strings from a basic Docs file', () => {
    const docsPath = path.join(fixturesDir, 'basic/BasicDocs.ts')
    const docs = extractDocsFromFile(docsPath)

    expect(docs.get('content')).toEqual({
      doc: 'Content of the component.',
      defaultValue: null,
    })
    expect(docs.get('label')).toEqual({
      doc: 'Label for the component.',
      defaultValue: null,
    })
    expect(docs.get('size')).toEqual({
      doc: 'The size of the component. Defaults to `medium`.',
      defaultValue: null,
    })
    expect(docs.get('zebra')).toEqual({
      doc: 'Use `false` to disable alternating row background colors.',
      defaultValue: 'true',
    })
    expect(docs.size).toBe(4)
  })

  it('extracts docs from a multi-export Docs file', () => {
    const docsPath = path.join(fixturesDir, 'multi-export/MultiDocs.ts')
    const docs = extractDocsFromFile(docsPath)

    expect(docs.get('value')).toEqual({
      doc: 'The current value.',
      defaultValue: null,
    })
    expect(docs.get('label')).toEqual({
      doc: 'Label for the field.',
      defaultValue: null,
    })
    expect(docs.get('onChange')).toEqual({
      doc: 'Called when the value changes.',
      defaultValue: null,
    })
    expect(docs.get('onFocus')).toEqual({
      doc: 'Called when the field receives focus.',
      defaultValue: null,
    })
    expect(docs.size).toBe(4)
  })

  it('extracts docs from a Docs file with string-key properties', () => {
    const docsPath = path.join(
      fixturesDir,
      'string-keys/StringKeysDocs.ts'
    )
    const docs = extractDocsFromFile(docsPath)

    expect(docs.get('aria-label')).toEqual({
      doc: 'Accessible label for the component.',
      defaultValue: null,
    })
    expect(docs.get('data-testid')).toEqual({
      doc: 'Test ID for the component.',
      defaultValue: null,
    })
    expect(docs.get('name')).toEqual({
      doc: 'The name attribute.',
      defaultValue: null,
    })
    expect(docs.size).toBe(3)
  })
})

// ── Unit tests for extractJsdocText ──

describe('extractJsdocText', () => {
  const { extractJsdocText } = ruleExports

  it('extracts text from single-line JSDoc', () => {
    // comment.value for /** Some text. */
    expect(extractJsdocText('* Some text. ')).toBe('Some text.')
  })

  it('extracts text from multi-line JSDoc', () => {
    // comment.value for:
    // /**
    //  * Some text.
    //  */
    expect(extractJsdocText('*\n * Some text.\n ')).toBe('Some text.')
  })

  it('joins multiple content lines', () => {
    expect(extractJsdocText('*\n * First line.\n * Second line.\n ')).toBe(
      'First line. Second line.'
    )
  })

  it('handles text with backticks', () => {
    expect(extractJsdocText('* Defaults to `0`. ')).toBe(
      'Defaults to `0`.'
    )
  })

  it('handles empty JSDoc', () => {
    expect(extractJsdocText('* ')).toBe('')
  })

  it('trims extra whitespace', () => {
    expect(extractJsdocText('*   Lots of space.   ')).toBe(
      'Lots of space.'
    )
  })

  it('excludes @tag lines from the text', () => {
    expect(
      extractJsdocText(
        '*\n * Some description.\n * @deprecated Use something else.\n '
      )
    ).toBe('Some description.')
  })

  it('excludes multiple tags from the text', () => {
    expect(
      extractJsdocText(
        '*\n * Description text.\n * @internal\n * @deprecated Will be removed.\n '
      )
    ).toBe('Description text.')
  })

  it('returns empty when only tags are present', () => {
    expect(extractJsdocText('* @deprecated Use newProp instead. ')).toBe(
      ''
    )
  })
})

// ── Unit tests for extractJsdocTags ──

describe('extractJsdocTags', () => {
  const { extractJsdocTags } = ruleExports

  it('extracts a single tag', () => {
    expect(
      extractJsdocTags('*\n * Description.\n * @deprecated Use X.\n ')
    ).toEqual(['@deprecated Use X.'])
  })

  it('extracts multiple tags', () => {
    expect(
      extractJsdocTags(
        '*\n * Description.\n * @internal\n * @deprecated Will be removed.\n '
      )
    ).toEqual(['@internal', '@deprecated Will be removed.'])
  })

  it('returns empty array when no tags', () => {
    expect(extractJsdocTags('* Just a description. ')).toEqual([])
  })

  it('handles tag with multi-line continuation', () => {
    expect(
      extractJsdocTags(
        '*\n * Description.\n * @deprecated This is deprecated\n *   and will be removed.\n '
      )
    ).toEqual(['@deprecated This is deprecated and will be removed.'])
  })

  it('extracts tag from single-line JSDoc', () => {
    expect(
      extractJsdocTags('* @deprecated Use newProp instead. ')
    ).toEqual(['@deprecated Use newProp instead.'])
  })
})

// ── Unit tests for splitDefaultFromDoc ──

describe('splitDefaultFromDoc', () => {
  const { splitDefaultFromDoc } = ruleExports

  it('splits a doc with Default: line', () => {
    expect(
      splitDefaultFromDoc('Some description. Default: `true`')
    ).toEqual({
      docText: 'Some description.',
      defaultValue: 'true',
    })
  })

  it('handles Default: with trailing period', () => {
    expect(
      splitDefaultFromDoc('Some description. Default: `false`.')
    ).toEqual({
      docText: 'Some description.',
      defaultValue: 'false',
    })
  })

  it('returns null defaultValue when no Default: line', () => {
    expect(splitDefaultFromDoc('Just a plain description.')).toEqual({
      docText: 'Just a plain description.',
      defaultValue: null,
    })
  })

  it('handles backtick values with special characters', () => {
    expect(
      splitDefaultFromDoc('The size of the component. Default: `medium`')
    ).toEqual({
      docText: 'The size of the component.',
      defaultValue: 'medium',
    })
  })

  it('handles numeric default values', () => {
    expect(splitDefaultFromDoc('The count. Default: `0`')).toEqual({
      docText: 'The count.',
      defaultValue: '0',
    })
  })
})

// ── Props types without an export group of their own ──

tester.run('sync-docs-jsdoc (shared, own and base props types)', rule, {
  valid: [
    // A key that the export groups describe differently is not checked.
    {
      code: `
        export type WidgetProps = {
          /** The value to show. */
          value?: string

          /** Any text. */
          mode?: string
        }
      `,
      filename: path.join(fixturesDir, 'shared-type/types.ts'),
    },

    // A key that the helpers give different default values is not checked.
    {
      code: `
        export type WidgetProps = {
          /** Any text. */
          size?: string
        }
      `,
      filename: path.join(fixturesDir, 'shared-type/types.ts'),
    },

    // A docs file with several exports that have their own entries, such as
    // one export per sub-component, is not used for the shared lookup.
    {
      code: `
        export type ManyProps = {
          /** Any text. */
          value?: string
          placeholder?: string
        }
      `,
      filename: path.join(fixturesDir, 'shared-many/types.ts'),
      options: [{ requireJsdoc: true }],
    },

    // When an export group has the type's name, such as "GuardEvents" for
    // "GuardProps", the shared lookup is not used.
    {
      code: `
        export type GuardProps = {
          /** Any text. */
          value?: string
        }
      `,
      filename: path.join(fixturesDir, 'shared-guard/types.ts'),
    },

    // A type that is not named after the docs file is not checked.
    {
      code: `
        export type WidgetOtherProps = {
          /** Any text. */
          value?: string
        }
      `,
      filename: path.join(fixturesDir, 'shared-type/types.ts'),
    },
  ],

  invalid: [
    // A props type named after the docs file gets the shared entries.
    {
      code: `
        export type WidgetProps = {
          /** Wrong description. */
          value?: string
        }
      `,
      output: `
        export type WidgetProps = {
          /**
           * The value to show.
           */
          value?: string
        }
      `,
      filename: path.join(fixturesDir, 'shared-type/types.ts'),
      errors: [
        {
          messageId: 'mismatchedJsdoc',
          data: {
            docsFile: 'WidgetDocs.ts',
            expected: 'The value to show.',
          },
        },
      ],
    },

    // The shared lookup also makes JSDoc required.
    {
      code: `
        export type WidgetProps = {
          value?: string
        }
      `,
      output: `
        export type WidgetProps = {
          /**
           * The value to show.
           */
          value?: string
        }
      `,
      filename: path.join(fixturesDir, 'shared-type/types.ts'),
      options: [{ requireJsdoc: true }],
      errors: [
        {
          messageId: 'missingJsdoc',
          data: {
            docsFile: 'WidgetDocs.ts',
            expected: 'The value to show.',
          },
        },
      ],
    },

    // A "...OwnProps" type gets the docs of its component.
    {
      code: `
        type WidgetPanelOwnProps = {
          /** Wrong description. */
          title?: string
        }
      `,
      output: `
        type WidgetPanelOwnProps = {
          /**
           * Title of the panel.
           */
          title?: string
        }
      `,
      filename: path.join(fixturesDir, 'shared-type/types.ts'),
      errors: [
        {
          messageId: 'mismatchedJsdoc',
          data: {
            docsFile: 'WidgetDocs.ts',
            expected: 'Title of the panel.',
          },
        },
      ],
    },

    // A "...BaseProps" type gets the docs of its component.
    {
      code: `
        type WidgetPanelBaseProps = {
          /** Wrong description. */
          title?: string
        }
      `,
      output: `
        type WidgetPanelBaseProps = {
          /**
           * Title of the panel.
           */
          title?: string
        }
      `,
      filename: path.join(fixturesDir, 'shared-type/types.ts'),
      errors: [
        {
          messageId: 'mismatchedJsdoc',
          data: {
            docsFile: 'WidgetDocs.ts',
            expected: 'Title of the panel.',
          },
        },
      ],
    },
  ],
})
