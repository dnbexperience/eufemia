import mdx from '@mdx-js/rollup'
import remarkGfm from 'remark-gfm'
import remarkFrontmatter from 'remark-frontmatter'
import { visit } from 'unist-util-visit'
import { toString } from 'mdast-util-to-string'
import type { Root } from 'hast'
import type { Heading, Root as MdastRoot, RootContent } from 'mdast'
import type { MdxJsxFlowElement } from 'mdast-util-mdx-jsx'
import path from 'node:path'

const DO_AND_DONT_VARIANTS: Record<string, string> = {
  Do: 'do',
  "Don't": 'dont',
}

// The variant of a paragraph that only holds a bold "Do" or "Don't" label
function getDoAndDontVariant(node: RootContent) {
  if (
    node.type !== 'paragraph' ||
    node.children.length !== 1 ||
    node.children[0].type !== 'strong'
  ) {
    return undefined
  }
  return DO_AND_DONT_VARIANTS[toString(node)]
}

// Show the lists of a "Do and don't" section side by side, while the page
// source and its markdown copy keep a plain label and list for each.
function remarkDoAndDont() {
  return (tree: MdastRoot) => {
    const start = tree.children.findIndex(
      (node) =>
        node.type === 'heading' && toString(node) === "Do and don't"
    )
    if (start === -1) {
      return
    }

    const { depth } = tree.children[start] as Heading
    const isSectionEnd = (node: RootContent) =>
      node.type === 'heading' && node.depth <= depth
    let end = start + 1
    while (
      end < tree.children.length &&
      !isSectionEnd(tree.children[end])
    ) {
      end++
    }

    const items: MdxJsxFlowElement[] = []
    for (const node of tree.children.slice(start + 1, end)) {
      const variant = getDoAndDontVariant(node)
      if (variant) {
        items.push({
          type: 'mdxJsxFlowElement',
          name: 'DoAndDontItem',
          attributes: [
            { type: 'mdxJsxAttribute', name: 'variant', value: variant },
          ],
          children: [node as MdxJsxFlowElement['children'][number]],
        })
      } else if (items.length && node.type !== 'heading') {
        items[items.length - 1].children.push(
          node as MdxJsxFlowElement['children'][number]
        )
      } else {
        return // keep other content as it is
      }
    }

    if (items.length) {
      tree.children.splice(start + 1, end - start - 1, {
        type: 'mdxJsxFlowElement',
        name: 'DoAndDont',
        attributes: [],
        children: items,
      } as RootContent)
    }
  }
}

// Keep the editor and highlighter in the route chunks that actually use them.
function routeCodeBlocks() {
  return (tree: Root) => {
    let hasCode = false
    visit(tree, 'element', (node) => {
      if (node.tagName === 'pre') {
        hasCode = true
        Object.assign(node, {
          type: 'mdxJsxFlowElement',
          name: 'PortalMarkdownCodeBlock',
          attributes: [],
        })
      }
    })
    if (hasCode) {
      tree.children.unshift({
        type: 'mdxjsEsm',
        value: '',
        data: {
          estree: {
            type: 'Program',
            sourceType: 'module',
            body: [
              {
                type: 'ImportDeclaration',
                attributes: [],
                specifiers: [
                  {
                    type: 'ImportDefaultSpecifier',
                    local: {
                      type: 'Identifier',
                      name: 'PortalMarkdownCodeBlock',
                    },
                  },
                ],
                source: {
                  type: 'Literal',
                  value: path
                    .resolve(
                      import.meta.dirname,
                      '../../../src/shared/tags/MarkdownCodeBlock.tsx'
                    )
                    .replaceAll('\\', '/'),
                },
              },
            ],
          },
        },
      })
    }
  }
}

export default function portalMdxPlugin() {
  return {
    enforce: 'pre' as const,
    ...mdx({
      providerImportSource: '@mdx-js/react',
      // portal-pages reads frontmatter from the source files directly.
      // Avoid exporting frontmatter from runtime MDX modules because
      // React Fast Refresh treats that as an incompatible export.
      remarkPlugins: [remarkGfm, remarkFrontmatter, remarkDoAndDont],
      rehypePlugins: [routeCodeBlocks],
    }),
  }
}
