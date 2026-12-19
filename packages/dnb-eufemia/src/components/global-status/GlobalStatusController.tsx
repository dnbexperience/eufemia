/**
 * Web GlobalStatus Component
 */

import { memo, useRef } from 'react'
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

type GlobalStatusControllerProps = {
  /**
   * The main ID. Defaults to `main`.
   */
  id?: string
  /**
   * Define a new stack ID so you can remove it with the same ID later on. Defaults to `null`.
   */
  statusId?: string
  /**
   * Set to `true` if you want that the component `<GlobalStatus.Add removeOnUnmount={true} ... />` should automatically remove the stacked status from the target **GlobalStatus** on component unmount. Defaults to `false`.
   */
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
    prevPropsRef.current = ownProps
  }

  // Sync provider when props change
  if (prevPropsRef.current !== ownProps) {
    providerRef.current?.update(statusIdRef.current, props)
    prevPropsRef.current = ownProps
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
