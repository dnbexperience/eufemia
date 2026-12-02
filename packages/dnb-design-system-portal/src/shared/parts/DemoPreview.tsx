import { Children, cloneElement, Fragment, isValidElement } from 'react'
import type { ReactElement, ReactNode } from 'react'
import type { PropertiesTableProps } from '@dnb/eufemia/src/shared/types'
import ComponentPreview from './ComponentPreview'
import type { Control, PreviewValue } from './ComponentPreview'

type Element = ReactElement<Record<string, unknown>>
type Components = Record<string, Element['type']>

type DemoPreviewProps<Values> = {
  component: string
  components: Components
  initialValues: Values
  properties?: PropertiesTableProps
  controls?: Partial<Record<keyof Values, Control<Values>>>
  omitEmpty?: Array<keyof Values>
  sourceImports?: string[]
  demosId?: string
  children: Element
}

export default function DemoPreview<
  Values extends Record<string, PreviewValue>,
>({
  component,
  components,
  initialValues,
  properties,
  controls,
  omitEmpty,
  sourceImports = [
    'import { ' +
      [
        ...new Set(
          Object.keys(components).map((name) => name.split('.')[0])
        ),
      ].join(', ') +
      " } from '@dnb/eufemia'",
  ],
  demosId,
  children,
}: DemoPreviewProps<Values>) {
  const target = components[component]

  function withValues(element: Element, values: Values): Element {
    if (element.type === target) {
      const props: Record<string, unknown> = { ...values }
      for (const name of omitEmpty ?? []) {
        if (values[name] === '') {
          props[String(name)] = undefined
        }
      }
      return cloneElement(element, props)
    }

    if (!element.props.children) {
      return element
    }

    return cloneElement(
      element,
      undefined,
      Children.map(element.props.children as ReactNode, (child) =>
        isValidElement<Record<string, unknown>>(child)
          ? withValues(child, values)
          : child
      )
    )
  }

  return (
    <ComponentPreview
      component={component}
      initialValues={initialValues}
      properties={properties}
      controls={controls}
      sourceImports={sourceImports}
      demosId={demosId}
      code={(element) => elementCode(element, components)}
    >
      {(values) => withValues(children, values)}
    </ComponentPreview>
  )
}

export function elementCode(
  element: Element,
  components: Components,
  indent = ''
): string {
  const {
    type,
    props: { children, ...props },
  } = element
  const name =
    typeof type === 'string'
      ? type
      : Object.keys(components).find((name) => components[name] === type)
  const childIndent = indent + '  '
  const attributes = Object.entries(props).flatMap(([name, value]) => {
    if (value === undefined || typeof value === 'function') {
      return []
    }
    if (value === true) {
      return name
    }
    if (typeof value === 'string' && !/["&<>\\\t\r\n]/.test(value)) {
      return name + '=' + JSON.stringify(value)
    }
    return (
      name + '={' + expressionCode(value, components, childIndent) + '}'
    )
  })
  const opening =
    attributes.length > 1
      ? '<' +
        name +
        '\n' +
        childIndent +
        attributes.join('\n' + childIndent) +
        '\n' +
        indent
      : ['<' + name, ...attributes].join(' ')

  if (type !== Fragment && children == null) {
    return opening + (attributes.length > 1 ? '/>' : ' />')
  }

  const start = type === Fragment ? '<>' : opening + '>'
  const end = type === Fragment ? '</>' : '</' + name + '>'
  if (
    typeof children === 'string' &&
    children === children.trim() &&
    !/[<>{}&\r\n]/.test(children)
  ) {
    return start + children + end
  }

  const childLines = Children.map(children as ReactNode, (child) => {
    if (child == null) {
      return ''
    }
    return (
      childIndent +
      (isValidElement<Record<string, unknown>>(child)
        ? elementCode(child, components, childIndent)
        : '{' + expressionCode(child, components, childIndent) + '}')
    )
  })
  return (
    start +
    '\n' +
    (childLines ?? []).filter(Boolean).join('\n') +
    '\n' +
    indent +
    end
  )
}

function expressionCode(
  value: unknown,
  components: Components,
  indent: string
): string {
  if (isValidElement<Record<string, unknown>>(value)) {
    return elementCode(value, components, indent)
  }
  if (Array.isArray(value)) {
    return (
      '[' +
      value
        .map((value) => expressionCode(value, components, indent))
        .join(', ') +
      ']'
    )
  }
  if (value !== null && typeof value === 'object') {
    return (
      '{ ' +
      Object.entries(value)
        .map(
          ([name, value]) =>
            JSON.stringify(name) +
            ': ' +
            expressionCode(value, components, indent)
        )
        .join(', ') +
      ' }'
    )
  }
  return JSON.stringify(value) ?? 'undefined'
}
