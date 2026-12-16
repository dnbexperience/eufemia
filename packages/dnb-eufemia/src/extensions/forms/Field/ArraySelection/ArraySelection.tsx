import { useContext, useMemo } from 'react'
import type { ComponentProps, JSX, ReactNode } from 'react'
import { clsx } from 'clsx'
import { Checkbox, HelpButton, Chip } from '../../../../components'
import type { FieldBlockProps, FieldBlockWidth } from '../../FieldBlock'
import FieldBlock from '../../FieldBlock'
import { useFieldProps } from '../../hooks'
import type { ReturnAdditional } from '../../hooks/useFieldProps'
import { checkForError } from '../../hooks/useFieldProps'
import type { DefaultErrorMessages, FieldProps, Path } from '../../types'
import { pickSpacingProps } from '../../../../components/flex/utils'
import mergeProps from '../../../../shared/helpers/mergeProps'
import type { HelpProps } from '../../../../components/help-button/HelpButtonInline'
import type { Data } from '../Selection'
import { countOptions, mapOptions } from '../Selection'
import DataContext from '../../DataContext/Context'
import useDataValue from '../../hooks/useDataValue'
import type { FormError } from '../../utils'
import type { CheckboxProps } from '../../../../components/Checkbox'
import type { ChipProps } from '../../../../components/Chip'
import ChipGroupContext from '../../../../components/chip/ChipGroupContext'
import withComponentMarkers from '../../../../shared/helpers/withComponentMarkers'
import splitGroupNameAttributes from '../../utils/splitGroupNameAttributes'
import {
  getUnavailableChoices,
  RemoveUnavailableChoices,
} from '../Selection/RemoveUnavailableChoices'

type OptionProps = ComponentProps<
  (props: {
    value: number | string
    error: Error | FormError | undefined
    title: ReactNode
    help: HelpProps
    className: string
    /**
     * For providing `<Field.Option>` components. Can also be a render function that receives `{ value, options }`, where `options` are from `data` or `dataPath` and may include additional custom properties.
     */
    children: ReactNode
    handleSelect: () => void
    /**
     * The size of the options. Can be `default`, `medium` or `large`. The button variants also support `small`. Consider rather setting field sizes with [Form.Appearance](/web/forms/Form/Appearance/).
     * Default: `"default"`
     */
    size?: ChipProps['size'] | CheckboxProps['size']
  }) => JSX.Element
>

type OptionValue = string | number
type RenderArraySelectionChildren = (params: {
  value: FieldArraySelectionProps['value']
  options: FieldArraySelectionProps['data']
}) => ReactNode

export type FieldArraySelectionProps = FieldProps<
  Array<OptionValue> | undefined
> & {
  /**
   * For providing `<Field.Option>` components. Can also be a render function that receives `{ value, options }`, where `options` are from `data` or `dataPath` and may include additional custom properties.
   */
  children?: ReactNode | RenderArraySelectionChildren
  /**
   * Choice of UI feature.
   * Default: `"checkbox"`
   */
  variant?: 'checkbox' | 'button' | 'checkbox-button'
  /**
   * Layout for the list of options.
   * Default: `"vertical"`
   */
  optionsLayout?: 'horizontal' | 'vertical'

  /**
   * Will set the width of the options. Use `small`, `medium` or `large` for predefined standard widths, `stretch` to fill available width. You can also set a custom width `{number}rem`.
   */
  width?: FieldBlockWidth

  /**
   * The path to the context data (Form.Handler). The context data object needs to have a `value` and a `title` property. The generated options will be placed above given JSX based children. When `children` is a function, the generated options are instead provided as `options` to the function.
   */
  dataPath?: Path

  /**
   * Data to be used for the component. The object needs to have a `value` and a `title` property.
   */
  data?: Data

  /**
   * The size of the options. Can be `default`, `medium` or `large`. The button variants also support `small`. Consider rather setting field sizes with [Form.Appearance](/web/forms/Form/Appearance/).
   * Default: `"default"`
   */
  size?: ChipProps['size'] | CheckboxProps['size']

  /**
   * Custom error messages for each type of error, overriding default messages. The messages can be a `React.ReactNode` or a string.
   */
  errorMessages?: DefaultErrorMessages & {
    minItems?: string
    maxItems?: string
  }
}

function ArraySelection(props: FieldArraySelectionProps) {
  const {
    fieldBlockProps: sharedFieldBlockProps,
    id,
    path,
    dataPath,
    data,
    className,
    variant = 'checkbox',
    layout = 'vertical',
    optionsLayout = 'vertical',
    value,
    hasError,
    info,
    warning,
    disabled,
    readOnly,
    size,
    width,
    emptyValue,
    htmlAttributes,
    handleChange,
    setDisplayValue,
    children,
    label,
    fieldIdentifier,
    dataContext,
  } = useFieldProps(props, { includeItemErrors: true })

  const { value: dataPathValue } = useDataValue<Data>(
    dataPath,
    undefined,
    {
      pathType: 'absolute',
    }
  )
  const dataList = dataPath ? dataPathValue : data
  const hasRenderPropChildren = typeof children === 'function'
  const renderedChildren = useMemo(() => {
    return resolveChildren(children, value, dataList)
  }, [children, dataList, value])

  const { groupNameAttributes, optionAttributes, hasGroupName } =
    splitGroupNameAttributes(htmlAttributes)

  const fieldBlockProps: FieldBlockProps = {
    ...sharedFieldBlockProps,
    ...groupNameAttributes,
    forId: id,
    className: clsx(
      'dnb-forms-field-array-selection',
      `dnb-forms-field-array-selection--variant-${
        variant === 'checkbox' ? 'checkbox' : 'button'
      }`,
      `dnb-forms-field-array-selection--layout-${layout}`,
      `dnb-forms-field-array-selection--options-layout--${optionsLayout}`,
      className
    ),
    contentClassName: 'dnb-forms-field-array-selection__options',
    disableStatusSummary: true,
    asFieldset: Boolean(label) || hasGroupName,
    fieldsetRole: 'group',
    ...pickSpacingProps(props),
  }
  if (!size) {
    fieldBlockProps.labelHeight = 'small'
  }
  if (width) {
    if (width === 'stretch') {
      fieldBlockProps.width = width
    }
    fieldBlockProps.contentWidth = width
  }

  const { options, activeOptions } = useArraySelectionOptions({
    id,
    path,
    variant,
    info,
    warning,
    emptyValue,
    htmlAttributes: optionAttributes,
    dataList: hasRenderPropChildren ? undefined : dataList,
    children: renderedChildren,
    value,
    disabled,
    size,
    hasError,
    handleChange,
  })
  setDisplayValue(getOptionLabels(activeOptions))

  const optionsResolved =
    (!dataPath && !('data' in props)) || Array.isArray(dataList)
  const unavailableChoices =
    hasError && !disabled && !readOnly && optionsResolved
      ? getUnavailableChoices(
          value,
          dataContext,
          fieldIdentifier,
          (choice) =>
            activeOptions.some((option) => option.value === choice) ||
            (hasRenderPropChildren &&
              dataList?.some((option) => option.value === choice))
        )
      : undefined

  const canRemoveUnavailable = Boolean(unavailableChoices?.size)

  return (
    <ChipGroupContext value={undefined}>
      <FieldBlock {...fieldBlockProps}>
        {options}
        {unavailableChoices && canRemoveUnavailable && (
          <RemoveUnavailableChoices
            className="dnb-forms-field-array-selection__remove-unavailable"
            onRemove={() => {
              const next = value.filter(
                (choice) => !unavailableChoices.has(choice)
              )
              handleChange(next.length > 0 ? next : emptyValue)
            }}
          />
        )}
      </FieldBlock>
    </ChipGroupContext>
  )
}

function resolveChildren(
  children: FieldArraySelectionProps['children'],
  value: FieldArraySelectionProps['value'],
  options: FieldArraySelectionProps['data']
) {
  if (typeof children === 'function') {
    return children({ value, options })
  }

  return children
}

export function useCheckboxOrToggleOptions({
  handleActiveData,
  ...props
}: Parameters<typeof useArraySelectionOptions>[0] & {
  handleActiveData?: (item: { labels: ReactNode[] }) => void
}) {
  const { options, activeOptions } = useArraySelectionOptions(props)
  handleActiveData?.({ labels: getOptionLabels(activeOptions) })
  return options
}

function getOptionLabels(options: OptionProps[]) {
  return options.map(({ title, children }) => title ?? children)
}

function useArraySelectionOptions({
  id,
  path,
  variant = 'checkbox',
  info,
  warning,
  emptyValue,
  htmlAttributes,
  dataList,
  children,
  value,
  disabled,
  size,
  hasError,
  handleChange,
}: {
  id: FieldArraySelectionProps['id']
  path?: FieldArraySelectionProps['path']
  /**
   * Choice of UI feature.
   * Default: `"checkbox"`
   */
  variant?: FieldArraySelectionProps['variant']
  info?: FieldArraySelectionProps['info']
  warning?: FieldArraySelectionProps['warning']
  emptyValue?: FieldArraySelectionProps['emptyValue']
  htmlAttributes?: FieldArraySelectionProps['htmlAttributes']
  dataList?: FieldArraySelectionProps['data']
  /**
   * For providing `<Field.Option>` components. Can also be a render function that receives `{ value, options }`, where `options` are from `data` or `dataPath` and may include additional custom properties.
   */
  children?: ReactNode
  value?: FieldArraySelectionProps['value']
  disabled?: FieldArraySelectionProps['disabled']
  /**
   * The size of the options. Can be `default`, `medium` or `large`. The button variants also support `small`. Consider rather setting field sizes with [Form.Appearance](/web/forms/Form/Appearance/).
   * Default: `"default"`
   */
  size?: FieldArraySelectionProps['size']
  hasError?: ReturnAdditional<
    FieldArraySelectionProps['value']
  >['hasError']
  handleChange?: ReturnAdditional<
    FieldArraySelectionProps['value']
  >['handleChange']
}) {
  const { setFieldInternals } = useContext(DataContext)
  const optionsCount = useMemo(
    () => countOptions(children) + (dataList?.length || 0),
    [dataList, children]
  )
  const activeOptions: Array<OptionProps> = []

  const createOption = (props: OptionProps, i: number) => {
    const {
      value: active,
      error,
      title,
      help,
      className,
      children,
      ...rest
    } = props

    if (value?.includes(active)) {
      activeOptions.push(props)
    }

    const label = title ?? children
    const suffix = help ? (
      <HelpButton size="small" title={help.title} disabled={false}>
        {help.content}
      </HelpButton>
    ) : undefined

    const handleSelect = () => {
      const newValue = value?.includes(active)
        ? value.filter((value) => value !== active)
        : [...(value ?? []), active]

      handleChange?.(
        newValue.length === 0 ? (emptyValue as typeof value) : newValue
      )
    }

    const Component = (
      variant === 'checkbox' ? Checkbox : Chip
    ) as typeof Checkbox & typeof Chip

    return (
      <Component
        id={optionsCount === 1 ? id : undefined}
        key={`option-${i}`}
        variant={variant === 'checkbox-button' ? 'checkbox' : undefined}
        size={size}
        {...(variant === 'checkbox' ? { label } : { text: label })}
        value={active}
        disabled={disabled}
        checked={value?.includes(active)}
        status={
          hasError || checkForError([error, info, warning])
            ? 'error'
            : undefined
        }
        suffix={suffix}
        {...mergeProps(
          {
            className: clsx(
              `dnb-forms-field-array-selection__${
                variant === 'checkbox' ? 'checkbox' : 'button'
              }`,
              className
            ),
            onChange: handleSelect,
          },
          htmlAttributes
        )}
        {...rest}
      />
    )
  }

  const options = [
    ...(dataList || []).map((props, i) =>
      createOption(props as OptionProps, i)
    ),
    ...(mapOptions(children, { createOption }) || []).filter(Boolean),
  ]

  if (path) {
    setFieldInternals?.(path + '/arraySelectionData', {
      props: activeOptions,
    })
  }

  return { options, activeOptions }
}

withComponentMarkers(ArraySelection, {
  _supportsSpacingProps: true,
})

export default ArraySelection
