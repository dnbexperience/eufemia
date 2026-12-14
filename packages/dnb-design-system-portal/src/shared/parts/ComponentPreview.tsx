import { useRef, useState } from 'react'
import type { ReactElement } from 'react'
import { Accordion, Button, Flex } from '@dnb/eufemia/src/components'
import P from '@dnb/eufemia/src/elements/P'
import { Provider } from '@dnb/eufemia/src/shared'
import { Field } from '@dnb/eufemia/src/extensions/forms'
import { reset } from '@dnb/eufemia/src/icons'
import type { PropertiesTableProps } from '@dnb/eufemia/src/shared/types'
import Anchor from '../tags/Anchor'
import ComponentBox from '../tags/ComponentBox'
import styles from './ComponentPreview.module.scss'

type Options = Record<string, string>
export type PreviewValue = string | boolean | number

export type Control<Values> = {
  label?: string
  disabled?: (values: Values) => boolean
  options?: Options | ((values: Values) => Options)
  stepper?: { minimum: number; maximum: number; decimalLimit?: number }
}

type ComponentPreviewProps<Values> = {
  component: string
  initialValues: Values
  normalizeValues?: (values: Values) => Values
  properties?: PropertiesTableProps
  primary?: keyof Values & string
  controls?: Partial<Record<keyof Values, Control<Values>>>
  demosId?: string
  sourceImports?: string[]
  code?: (content: ReactElement<Record<string, unknown>>) => string
  children: (
    values: Values,
    updateValues: (updates: Partial<Values>) => void
  ) => ReactElement<Record<string, unknown>>
}

export default function ComponentPreview<
  Values extends Record<string, PreviewValue>,
>({
  component,
  initialValues,
  normalizeValues,
  properties,
  primary,
  controls,
  demosId = 'demos',
  sourceImports = ['import { ' + component + " } from '@dnb/eufemia'"],
  code = (content) => previewCode(component, content.props),
  children,
}: ComponentPreviewProps<Values>) {
  const [values, setValues] = useState(initialValues)
  const propertiesRef = useRef<HTMLFieldSetElement>(null)
  const keys = Object.keys(initialValues) as Array<keyof Values & string>
  const interactive = keys.filter(
    (name) =>
      typeof initialValues[name] !== 'string' || getControlOptions(name)
  )
  const visible = [
    ...new Set([...(primary ? [primary] : []), ...interactive, ...keys]),
  ].slice(0, 3)
  const more = keys.filter((name) => !visible.includes(name))
  const hasChanges = keys.some(
    (name) => values[name] !== initialValues[name]
  )

  function updateValues(updates: Partial<Values>) {
    setValues((current) => {
      const merged = { ...current, ...updates }
      const next = normalizeValues?.(merged) ?? merged
      for (const name of keys) {
        const options = controls?.[name]?.options
        if (
          typeof options === 'function' &&
          !Object.hasOwn(options(next), String(next[name]))
        ) {
          next[name] = initialValues[name]
        }
      }
      return next
    })
  }

  function getControlOptions(name: keyof Values & string) {
    return (
      controls?.[name]?.options ?? literalOptions(properties?.[name]?.type)
    )
  }

  function renderControl(name: keyof Values & string) {
    const value = values[name]
    const control = controls?.[name]
    const label = control?.label ?? controlLabel(name)
    const disabled = control?.disabled?.(values)
    const stepper = control?.stepper
    const changeValue = (value: PreviewValue) => {
      updateValues({ [name]: value } as Partial<Values>)
    }

    if (typeof value === 'boolean') {
      return (
        <Field.Boolean
          key={name}
          label={label}
          disabled={disabled}
          value={value}
          onChange={(value) => changeValue(Boolean(value))}
        />
      )
    }

    const controlOptions = getControlOptions(name)
    const options =
      typeof controlOptions === 'function'
        ? controlOptions(values)
        : controlOptions

    if (options && !stepper) {
      // Field.Selection needs a nonempty key for the empty-string option.
      return (
        <Field.Selection
          key={name}
          label={label}
          disabled={disabled}
          variant="dropdown"
          width="stretch"
          value={':' + value}
          data={Object.entries(options).map(([value, title]) => ({
            value: ':' + value,
            title,
          }))}
          onChange={(selection) => {
            const next = String(selection ?? '').slice(1)
            changeValue(typeof value === 'number' ? Number(next) : next)
          }}
        />
      )
    }

    if (typeof value === 'number') {
      return (
        <Field.Number
          key={name}
          label={label}
          disabled={disabled}
          value={value}
          width="stretch"
          showStepControls={Boolean(stepper)}
          {...stepper}
          onChange={(next) => {
            if (
              stepper &&
              (next == null ||
                next < stepper.minimum ||
                next > stepper.maximum)
            ) {
              return
            }
            changeValue(next ?? initialValues[name])
          }}
        />
      )
    }

    return (
      <Field.String
        key={name}
        label={label}
        disabled={disabled}
        value={value}
        width="stretch"
        onChange={(value) => changeValue(value ?? '')}
      />
    )
  }

  const content = children(values, updateValues)
  // Portal pages are in English, while the preview follows the component locale
  const panel = (
    <Provider locale="en-GB">
      <fieldset
        aria-label="Properties"
        className={styles['dnb-component-preview__properties']}
        ref={propertiesRef}
        tabIndex={-1}
      >
        <Flex.Stack element="div" layoutEngine="css">
          {visible.map(renderControl)}
          {more.length > 0 && (
            <Accordion variant="tertiary" title="More properties">
              <Flex.Stack
                element="div"
                layoutEngine="css"
                wrap={false}
                innerSpace={{ top: 'small' }}
              >
                {more.map(renderControl)}
              </Flex.Stack>
            </Accordion>
          )}
        </Flex.Stack>
      </fieldset>
    </Provider>
  )
  const resetButton = hasChanges && (
    <Button
      text="Reset"
      variant="tertiary"
      icon={reset}
      iconPosition="left"
      onClick={() => {
        propertiesRef.current?.focus({ preventScroll: true })
        setValues(initialValues)
      }}
    />
  )

  return (
    <>
      <P>
        Change the properties to see how the component looks and behaves.
        See Demos for recommended usage patterns and examples.
      </P>
      <P top="x-small">
        <Anchor href={'#' + demosId} icon="arrow_down">
          Demos
        </Anchor>
      </P>
      <ComponentBox
        hideCode
        stableName={'preview-' + component.toLowerCase()}
        sourceImports={sourceImports}
        preview={{
          content,
          properties: panel,
          toolbarAction: resetButton,
        }}
      >
        {code(content)}
      </ComponentBox>
    </>
  )
}

function previewCode(component: string, props: Record<string, unknown>) {
  const attributes = Object.entries(props).flatMap(([name, value]) => {
    if (typeof value === 'boolean') {
      return value ? name : name + '={false}'
    }
    if (typeof value === 'number') {
      return name + '={' + value + '}'
    }
    if (typeof value === 'string') {
      const string = JSON.stringify(value)
      return (
        name +
        '=' +
        (/["&<>\s\\]/.test(value.replace(/ /g, ''))
          ? '{' + string + '}'
          : string)
      )
    }
    return []
  })

  return attributes.length > 1
    ? '<' + component + '\n  ' + attributes.join('\n  ') + '\n/>'
    : ['<' + component, ...attributes, '/>'].join(' ')
}

function literalOptions(type: PropertiesTableProps[string]['type']) {
  if (
    !Array.isArray(type) ||
    !type.length ||
    !type.every((entry) => /^"[^"]*"$/.test(entry))
  ) {
    return undefined
  }

  return Object.fromEntries(
    type.map((entry) => {
      const value = entry.slice(1, -1)
      return [value, controlLabel(value)]
    })
  )
}

function controlLabel(name: string) {
  const label = name.replace(
    /[A-Z]/g,
    (letter) => ' ' + letter.toLowerCase()
  )
  return label.charAt(0).toUpperCase() + label.slice(1)
}
