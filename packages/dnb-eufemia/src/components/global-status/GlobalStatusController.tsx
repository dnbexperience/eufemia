/**
 * Web GlobalStatus Component
 */

import { isValidElement, memo, useRef } from 'react'
import type { MemoExoticComponent } from 'react'
import withComponentMarkers from '../../shared/helpers/withComponentMarkers'
import useMountEffect from '../../shared/helpers/useMountEffect'
import GlobalStatusProvider from './GlobalStatusProvider'
import { removeUndefinedProps } from '../../shared/component-helper'
import type {
  GlobalStatusAddProps,
  GlobalStatusInterceptorProps,
} from './GlobalStatus'

type WindowWithProvider = Window & {
  GlobalStatusProvider?: typeof GlobalStatusProvider
}

export class GlobalStatusInterceptor {
  provider: ReturnType<typeof GlobalStatusProvider.init>
  statusId: string | undefined

  constructor(props: GlobalStatusInterceptorProps) {
    let GSP: typeof GlobalStatusProvider | null = null
    try {
      GSP = GlobalStatusProvider
    } catch (e) {
      // do nothing
    }
    if (!GSP && typeof window !== 'undefined') {
      GSP = (window as WindowWithProvider).GlobalStatusProvider
    }

    this.provider = GSP.init(props.id || 'main', (provider) => {
      const { statusId } = provider.add(props)

      // current status id
      this.statusId = statusId
    })

    return this
  }
  add(props: Partial<GlobalStatusAddProps>) {
    return this.provider.add({ statusId: this.statusId, ...props })
  }
  update(props: Record<string, unknown>) {
    return this.provider.update(this.statusId, props)
  }
  remove() {
    return this.provider.remove(this.statusId)
  }
}

function initProvider(id: string) {
  let GSP: typeof GlobalStatusProvider | null = null
  try {
    GSP = GlobalStatusProvider
  } catch (e) {
    // do nothing
  }
  if (!GSP && typeof window !== 'undefined') {
    GSP = (window as WindowWithProvider).GlobalStatusProvider
  }
  return GSP.init(id)
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return (
    value !== null &&
    typeof value === 'object' &&
    Object.getPrototypeOf(value) === Object.prototype &&
    !isValidElement(value)
  )
}

// Copy arrays and plain objects (like items), because the provider adds
// an itemId to each item, and that should not count as a change
function copyProps<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map(copyProps) as T
  }
  if (isPlainObject(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, copyProps(item)])
    ) as T
  }
  return value
}

function isEqualProps(
  a: unknown,
  b: unknown,
  { ignoreFunctions = false } = {}
): boolean {
  if (Object.is(a, b)) {
    return true
  }
  if (
    ignoreFunctions &&
    typeof a === 'function' &&
    typeof b === 'function'
  ) {
    return true
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    return (
      a.length === b.length &&
      a.every((item, i) => isEqualProps(item, b[i], { ignoreFunctions }))
    )
  }
  if (isPlainObject(a) && isPlainObject(b)) {
    const keys = Object.keys(a)
    return (
      keys.length === Object.keys(b).length &&
      keys.every(
        (key) =>
          key in b && isEqualProps(a[key], b[key], { ignoreFunctions })
      )
    )
  }
  return false
}

type GlobalStatusControllerProps = {
  id?: string
  statusId?: string
  removeOnUnmount?: boolean
  [key: string]: unknown
}

const globalStatusControllerDefaultProps: Partial<GlobalStatusControllerProps> =
  {
    id: 'main',
    statusId: null,
    removeOnUnmount: false,
  }

// This is the Update controller
function GlobalStatusControllerComponent(
  ownProps: GlobalStatusControllerProps
): null {
  const props = {
    ...globalStatusControllerDefaultProps,
    ...removeUndefinedProps({ ...ownProps }),
  }

  const providerRef =
    useRef<ReturnType<typeof GlobalStatusProvider.init>>(undefined)
  const statusIdRef = useRef<string | undefined>(undefined)
  const prevPropsRef = useRef<GlobalStatusControllerProps | undefined>(
    undefined
  )
  const removeOnUnmountRef = useRef(props.removeOnUnmount)
  removeOnUnmountRef.current = props.removeOnUnmount

  // Initialize provider
  if (!providerRef.current) {
    providerRef.current = initProvider(props.id)
    prevPropsRef.current = copyProps(ownProps)
  }

  // Sync provider when props change.
  // Inline props are new objects on every render, so compare the values.
  // Only a content change moves this message to the top of the stack,
  // so a status the user has closed does not open again on a re-render.
  if (!isEqualProps(prevPropsRef.current, ownProps)) {
    const preventRestack = isEqualProps(prevPropsRef.current, ownProps, {
      ignoreFunctions: true,
    })

    // Copy before the update, because the update adds the item ids
    prevPropsRef.current = copyProps(ownProps)

    providerRef.current?.update(statusIdRef.current, props, {
      preventRestack,
    })
  }

  // Register on mount, remove on unmount
  useMountEffect(() => {
    const { statusId } = providerRef.current.add(props)
    statusIdRef.current = statusId

    return () => {
      if (providerRef.current && removeOnUnmountRef.current) {
        providerRef.current.remove(statusIdRef.current)
        /**
         * For now, do not unbind, because of re-render issues
         */
        // providerRef.current.unbind()
        // providerRef.current = null
      }
    }
  })

  return null
}

const GlobalStatusController = memo(
  GlobalStatusControllerComponent
) as MemoExoticComponent<typeof GlobalStatusControllerComponent> & {
  Remove: typeof GlobalStatusRemove
  Update: typeof GlobalStatusController
}

type GlobalStatusRemovePropsLocal = {
  id?: string
  statusId?: string
  [key: string]: unknown
}

const globalStatusRemoveDefaultProps: Partial<GlobalStatusRemovePropsLocal> =
  {
    id: 'main',
  }

function GlobalStatusRemoveComponent(
  ownProps: GlobalStatusRemovePropsLocal
): null {
  const props = {
    ...globalStatusRemoveDefaultProps,
    ...removeUndefinedProps({ ...ownProps }),
  }

  const providerRef =
    useRef<ReturnType<typeof GlobalStatusProvider.init>>(undefined)
  const prevPropsRef = useRef<GlobalStatusRemovePropsLocal | undefined>(
    undefined
  )

  // Initialize provider
  if (!providerRef.current) {
    providerRef.current = initProvider(props.id)
    prevPropsRef.current = ownProps
  }

  // Sync provider when props change
  if (prevPropsRef.current !== ownProps) {
    providerRef.current?.update(props.statusId, props)
    prevPropsRef.current = ownProps
  }

  useMountEffect(() => {
    providerRef.current.remove(props.statusId, props)
  })

  return null
}

const GlobalStatusRemove = memo(GlobalStatusRemoveComponent)

GlobalStatusController.Remove = GlobalStatusRemove
GlobalStatusController.Update = GlobalStatusController

withComponentMarkers(GlobalStatusController, {
  _supportsSpacingProps: true,
})

export default GlobalStatusController
export { GlobalStatusRemove }
