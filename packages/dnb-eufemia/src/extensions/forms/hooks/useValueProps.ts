import {
  useCallback,
  useContext,
  useEffect,
  useReducer,
  useRef,
} from 'react'
import type { Path, ValueProps } from '../types'
import useExternalValue from './useExternalValue'
import usePath from './usePath'
import DataContext from '../DataContext/Context'
import ValueProviderContext from '../Value/Provider/ValueProviderContext'
import SummaryListContext from '../Value/SummaryList/SummaryListContext'

export type UseValueProps<Value> = ValueProps<Value>

export default function useValueProps<Value = unknown, Props = unknown>(
  localProps: Props & ValueProps<Value>
): Props & ValueProps<Value> {
  const [, forceUpdate] = useReducer(() => ({}), {})

  const { extend } = useContext(ValueProviderContext)
  const props = extend(localProps)

  // Only to log a warning in the Value.SummaryList component
  const { verifyChild } = useContext(SummaryListContext) || {}
  verifyChild?.()

  const {
    path: pathProp,
    value: valueProp,
    itemPath,
    defaultValue,
    inheritVisibility,
    inheritLabel,
    transformIn = (external: unknown) => external as Value,
    toInput = (internal: Value) => internal,
    fromExternal = (external: Value) => external,
  } = props

  const transformers = useRef({
    transformIn,
    toInput,
    fromExternal,
  })

  const { path } = usePath({ path: pathProp, itemPath })

  const externalValue =
    useExternalValue<Value>({
      path,
      itemPath,
      value: valueProp,
      transformers,
    }) ?? defaultValue

  const {
    fieldInternalsRef,
    mountedFieldsRef,
    setValueInternals,
    setFieldEventListener,
  } = useContext(DataContext) || {}
  setValueInternals?.(path, props)

  useEffect(() => {
    if (!inheritLabel && !inheritVisibility) {
      return undefined
    }

    const onMount = () => {
      // This is needed to make values, rendered before the field, to get the correct visibility state
      requestAnimationFrame(forceUpdate)
    }
    setFieldEventListener?.(path, 'onMount', onMount)

    return () => {
      setFieldEventListener?.(path, 'onMount', onMount, {
        remove: true,
      })
    }
  }, [setFieldEventListener, path, inheritVisibility, inheritLabel])

  const shouldBeVisible = useCallback(
    (path: Path): boolean => {
      const item = mountedFieldsRef?.current?.get(path)

      if (!item || !inheritVisibility) {
        return true
      }

      return (
        item.isVisible !== false &&
        (item.isPreMounted !== false || item.wasStepChange === true)
      )
    },
    [inheritVisibility, mountedFieldsRef]
  )

  const value = shouldBeVisible(path)
    ? transformIn(toInput(externalValue))
    : undefined

  const { defaultLabel, ...rest } = props

  // A field with a hidden or empty label has no label to inherit
  const inheritedLabel = inheritLabel
    ? fieldInternalsRef?.current?.[path]?.props?.label || undefined
    : undefined

  const label = props.label ?? inheritedLabel ?? defaultLabel

  return { ...rest, label, value } as typeof props
}
