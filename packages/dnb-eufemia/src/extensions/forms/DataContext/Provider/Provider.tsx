import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
} from 'react'
import type { ReactNode, RefObject } from 'react'
import type { JsonObject } from '../../utils/json-pointer'
import pointer, { isPath } from '../../utils/json-pointer'
import type { z, FormError } from '../../utils'
import type { AjvInstance } from '../../utils/ajv'
import {
  isZodSchema,
  createZodValidator,
  zodErrorsToFormErrors,
} from '../../utils'
import { hasAsyncValidatorBehavior } from '../../utils/validatorOptions'
import type {
  GlobalErrorMessagesWithPaths,
  SubmitState,
  Path,
  EventStateObject,
  OnSubmit,
  OnSubmitReturn,
  OnChange,
  EventReturnWithStateObject,
  ValueProps,
  OnSubmitParams,
  OnSubmitRequest,
  CountryCode,
  PathStrict,
  Schema,
} from '../../types'
import type { IsolationProviderProps } from '../../Form/Isolation/Isolation'
import type { ValidateFunction, ErrorObject } from 'ajv/dist/2020.js'
import { debounce, warn } from '../../../../shared/helpers'
import FieldPropsProvider from '../../Field/Provider'
import useUpdateEffect from '../../../../shared/helpers/useUpdateEffect'
import GlobalStatusProvider from '../../../../components/global-status/GlobalStatusProvider'
import { isAsync } from '../../../../shared/helpers/isAsync'
import type { SharedStateId } from '../../../../shared/helpers/useSharedState'
import {
  SharedStateScopeContext,
  createReferenceKey,
  createSharedState,
  preSeedSharedState,
  shallowEqual,
  useSharedState,
  useSharedStateStore,
} from '../../../../shared/helpers/useSharedState'
import type { ContextProps } from '../../../../shared/Context'
import SharedContext from '../../../../shared/Context'
import useTranslation from '../../hooks/useTranslation'
import { appendPath } from '../../hooks/usePath'
import { DEFAULT_ASYNC_SUBMIT_TIMEOUT } from '../../defaults'
import type {
  ContextState,
  EventListenerCall,
  FieldInternalsRef,
  ValueInternalsRef,
  FilterData,
  FilterDataHandler,
  MountState,
  TransformData,
  VisibleDataHandler,
  DataPathHandlerParameters,
  SectionSchemaRegistration,
} from '../Context'
import DataContext from '../Context'
import DataContextRefContext from '../DataContextRefContext'
import { structuredClone } from '../../../../shared/helpers/structuredClone'
import useCanUseDOM from '../../../../shared/helpers/useCanUseDOM'
import {
  getWebStorage,
  readWebStorageJSON,
} from '../../../../shared/helpers/webStorage'

import { useIsomorphicLayoutEffect as useLayoutEffect } from '../../../../shared/helpers/useIsomorphicLayoutEffect'

export type SharedAttachments<Data = unknown> = {
  visibleDataHandler?: VisibleDataHandler<Data>
  filterDataHandler?: FilterDataHandler<Data>
  validationVersion?: number
  showAllErrors?: ContextState['showAllErrors']
  hasErrors?: ContextState['hasErrors']
  hasFieldError?: ContextState['hasFieldError']
  setShowAllErrors?: ContextState['setShowAllErrors']
  setSubmitState?: ContextState['setSubmitState']
  updateDataValue?: ContextState['updateDataValue']
  clearData?: () => void
  setData?: ContextState['setData']
  fieldConnectionsRef?: ContextState['fieldConnectionsRef']
  fieldStatusRef?: RefObject<Record<Path, EventStateObject>>
  fieldErrorRef?: ContextState['fieldErrorRef']
  internalDataRef?: ContextState['internalDataRef']
}

export type DataContextProviderProps<Data extends JsonObject> =
  IsolationProviderProps<Data> & {
    /**
     * Unique id for connecting Form.Handler and helper tools such as Form.useData.
     */
    id?: SharedStateId
    /**
     * If needed, you can define a custom [GlobalStatus](/web/components/global-status) id. Defaults to `main`.
     */
    globalStatusId?: string
    /**
     * Dynamic source data used as both initial data, and updates internal data if changed after mount.
     */
    data?: Data
    /**
     * Default source data is used only when no other source is provided and does not trigger updates after mount. Initializing fields with an empty value is optional. If you do, use the field's `emptyValue`, which is often `undefined`.
     */
    defaultData?: Data
    /**
     * Data that replaces the data set when it is cleared with `clearData`. Can be a function that receives the current data and returns the new data.
     */
    emptyData?: unknown
    /**
     * JSON Schema for validation of the data set. IMPORTANT: When using JSON Schema validation, you MUST provide an `ajvInstance` property.
     */
    schema?: Schema<Data>
    /**
     * REQUIRED when using JSON Schema validation. Provide your own custom Ajv instance: `import { makeAjvInstance } from "@dnb/eufemia/extensions/forms"` and pass `ajvInstance={makeAjvInstance()}`. This ensures your bundle only includes AJV when you actually need it. More info in the [Schema validation](/web/forms/Form/schema-validation/#custom-ajv-instance-and-keywords) section.
     */
    ajvInstance?: AjvInstance
    /**
     * Object containing error messages by message key (e.g. `Field.errorRequired`), or by JSON Pointer path for messages that only apply to the field with that path. The messages can be a `React.ReactNode` or a string.
     */
    errorMessages?: GlobalErrorMessagesWithPaths
    /**
     * Mutate the data context (internally as well) based on your criteria: `({ path, value, data, properties, internal }) => 'new value'`. It will iterate on each data entry (/path). It runs on the initial `data` or `defaultData`, when the `data` property changes, and on every change in the form. Data set with `Form.setData`, or with `Form.useData` and an `id`, is transformed with the next change in the form. On the initial data, `props`, `label` and `displayValue` are not available yet.
     */
    transformIn?: TransformData
    /**
     * Mutate the data before it enters `onSubmit` or `onChange` based on your criteria: `({ path, value, data, properties, internal }) => 'new value'`. It will iterate on each data entry (/path).
     */
    transformOut?: TransformData
    /**
     * Will be called when a value of a field was changed by the user, with the data set (including the changed value) as argument. When an async function is provided, it will show an indicator on the current label during a field change. Related properties: `minimumAsyncBehaviorTime` and `asyncSubmitTimeout`. You can return an error or an object with these keys `{ info: 'Info message', warning: 'Warning message', error: Error('My error') } as const`, or `{ success: 'saved' }` to indicate the field was saved. Will emit unvalidated by default and validated when an async function is provided (like `onSubmit`). The second parameter is an object containing the `filterData` function.
     */
    onChange?: OnChange<Data>
    /**
     * Will be called when a value of a field was changed by the user, with the `path` (JSON Pointer) and new `value` as arguments. Can be an async function. Will emit unvalidated by default and validated when `onChange` is an async function.
     */
    onPathChange?: (
      path: Path,
      value: unknown
    ) =>
      | EventReturnWithStateObject
      | void
      | Promise<EventReturnWithStateObject | void>
    /**
     * Will be called (on validation success) when the user submits the form (e.g. by clicking a [Form.SubmitButton](/web/forms/Form/SubmitButton) component inside), with the data set as argument. When an async function is provided, it will show an indicator on the submit button during the form submission. All form elements will be disabled during the submit. The indicator will be shown for a minimum of 1 second. Related properties: `minimumAsyncBehaviorTime` and `asyncSubmitTimeout`. You can return an error or an object with these keys `{ status: 'pending', info: 'Info message', warning: 'Warning message', error: Error('My error') } as const` to be shown in a [FormStatus](/web/components/form-status). Will only emit when every validation has passed. The second parameter is an object containing the `filterData`, `reduceToVisibleFields`, `transformData`, `resetForm` and `clearData` functions.
     */
    onSubmit?: OnSubmit<Data>
    /**
     * Will be called when the user tries to submit, but errors stop the data from being submitted. The first parameter is an object containing the `getErrors` method, returning an array with field errors. Each error object contains the `path`, `error` and `properties` of the field. You can use this to log the errors before the form is submitted. You can return an error or an object with these keys `{ info: 'Info message', warning: 'Warning message', error: Error('My error') } as const` to be shown in a [FormStatus](/web/components/form-status) at the form level. Supports async functions.
     */
    onSubmitRequest?: OnSubmitRequest
    /**
     * Will be called after onSubmit has finished and had no errors. It supports the same return values as `onSubmit` and will be merged together.
     */
    onSubmitComplete?: (
      data: Data,
      /**
       * The result of the onSubmit function
       */
      result: unknown
    ) =>
      | EventReturnWithStateObject
      | void
      | Promise<EventReturnWithStateObject | void>
    /**
     * Will be called when the form is committed.
     * For internal use only.
     */
    onUpdateDataValue?: ContextState['updateDataValue']
    /**
     * Minimum time to display the submit indicator. Defaults to 1s.
     */
    minimumAsyncBehaviorTime?: number
    /**
     * The maximum time to display the submit indicator before it changes back to normal. In case something went wrong during submission. It also limits how long a field waits for an async `onChange` or validator before it clears its pending state. A submit waiting for that field is canceled and must be retried. Defaults to 30s.
     */
    asyncSubmitTimeout?: number
    /**
     * True for the UI to scroll to the top of the page when data is submitted.
     */
    scrollTopOnSubmit?: boolean
    /**
     * Key for saving active data to session storage and loading it on mount. The stored data is removed after a successful submit.
     */
    sessionStorageId?: string
    /**
     * Will change the country code for fields supporting `countryCode`.
     * You can also set a path as the value, e.g. `/myCountryCodePath`.
     */
    countryCode?: ContextState['countryCode']
    /**
     * Locale (language) to use for all nested Eufemia components.
     */
    locale?: ContextProps['locale']
    /**
     * Provide translation strings. Can be a flat or nested object keyed by locale, e.g. `{ "nb-NO": { MyKey: "value" } }`. See [Localization](/web/styling-and-themes/configuration/localization).
     */
    translations?: ContextProps['translations']
    /**
     * Async function that receives the current locale and returns a translations object. Called on mount and when the locale changes. Loaded translations are merged on top of static `translations`. See [Load translations dynamically](/web/styling-and-themes/configuration/localization/#load-translations-dynamically).
     */
    translationsLoader?: ContextProps['translationsLoader']
    /**
     * Message formatter for advanced message formatting (e.g. ICU MessageFormat).
     * Import and pass `icu` from `@dnb/eufemia/shared` to enable
     * pluralization, select, and other ICU features in translation strings.
     */
    messageFormatter?: ContextProps['messageFormatter']
    /**
     * Make all fields required.
     */
    required?: boolean
    /**
     * Disable all fields.
     */
    disabled?: boolean
    /**
     * Contents.
     */
    children: ReactNode
  }

const isArrayJsonPointer = /^\/\d+(\/|$)/

export default function Provider<Data extends JsonObject>(
  props: DataContextProviderProps<Data>
) {
  const [, forceUpdate] = useReducer(() => ({}), {})

  const {
    id,
    globalStatusId = 'main',
    defaultData,
    emptyData,
    data,
    schema,
    onChange,
    onPathChange,
    onSubmit,
    onSubmitRequest,
    onSubmitComplete,
    onCommit,
    onClear,
    onUpdateDataValue,
    scrollTopOnSubmit,
    minimumAsyncBehaviorTime,
    asyncSubmitTimeout,
    sessionStorageId,
    ajvInstance,
    transformIn,
    transformOut,
    countryCode,
    locale,
    translations,
    translationsLoader,
    messageFormatter,
    required,
    errorMessages,
    isolate,
    children,
    ...rest
  } = props

  // Prop error handling
  if (data !== undefined && sessionStorageId !== undefined) {
    throw new Error(
      'Use "defaultData" instead of "data" when using sessionStorageId'
    )
  }

  const { hasContext } = useContext(DataContext) || {}

  if (hasContext && !isolate) {
    throw new Error('DataContext (Form.Handler) cannot be nested')
  }

  // - Element
  const formElementRef = useRef<HTMLFormElement>(null)
  const mountedRef = useRef(true)

  useLayoutEffect(() => {
    mountedRef.current = true

    return () => {
      mountedRef.current = false
    }
  }, [])

  const sharedStateStore = useSharedStateStore()

  // - Locale
  const { locale: sharedLocale } = useContext(SharedContext) || {}
  const translation = useTranslation().Field

  // - Ajv (lazy initialization)
  const ajvRef = useRef<AjvInstance>(undefined)
  const getAjvInstance = useCallback(() => {
    if (!ajvRef.current) {
      ajvRef.current = ajvInstance
    }
    return ajvRef.current
  }, [ajvInstance])

  // Warn if JSON Schema is provided but no custom ajvInstance prop was passed
  useEffect(() => {
    if (schema && !isZodSchema(schema) && !ajvInstance) {
      warn(
        'Form.Handler received a JSON Schema but no ajvInstance. Provide ajvInstance={makeAjvInstance()} to enable schema validation.'
      )
    }
  }, [schema, ajvInstance])

  // - Paths
  const mountedFieldsRef: ContextState['mountedFieldsRef'] = useRef(
    new Map()
  )

  // - Snapshots
  const snapshotsRef: ContextState['snapshotsRef'] = useRef(new Map())
  const existingFieldsRef: ContextState['existingFieldsRef'] = useRef(
    new Map()
  )

  // - Errors from provider validation (the whole data set)
  const hasVisibleErrorRef = useRef<Map<Path, boolean>>(new Map())
  const errorsRef = useRef<Record<Path, FormError> | undefined>(undefined)
  // Fields translate error messages in place, so compare the validator output
  const errorsSignatureRef = useRef(getErrorsSignature(undefined))
  const renderedErrorsSignatureRef = useRef(errorsSignatureRef.current)
  const addSetShowAllErrorsRef = useRef<
    Array<(showAllErrors: boolean) => void>
  >([])
  const showAllErrorsRef = useRef<number | boolean>(false)
  const showGlobalStatusRef = useRef<boolean>(false)
  const setShowAllErrors = useCallback((showAllErrors: boolean) => {
    showAllErrorsRef.current = showAllErrors ? Date.now() : showAllErrors
    showGlobalStatusRef.current = showAllErrors
    forceUpdate()
    addSetShowAllErrorsRef.current.forEach((fn) => fn?.(showAllErrors))
  }, [])
  const executeSectionValidators = useCallback(
    (contextErrors?: Record<Path, FormError>) => {
      if (!sectionSchemasRef.current.size) {
        const hasContextErrors =
          contextErrors && Object.keys(contextErrors).length > 0
        errorsRef.current = hasContextErrors ? contextErrors : undefined
        return errorsRef.current
      }

      const sectionErrors: Record<Path, FormError> = {}

      sectionSchemasRef.current.forEach(({ path, schema, validator }) => {
        if (!validator) {
          return undefined
        }

        const normalizedPath = path || '/'
        const sectionData =
          normalizedPath === '/'
            ? internalDataRef.current
            : pointer.has(internalDataRef.current, normalizedPath)
              ? pointer.get(internalDataRef.current, normalizedPath)
              : undefined

        const validationResult = validator(sectionData)
        if (validationResult === true) {
          return undefined
        }

        let errors: Record<Path, FormError> = {}

        if (isZodSchema(schema)) {
          const issues = validator.errors as z.core.$ZodIssue[] | undefined
          if (issues?.length) {
            errors = zodErrorsToFormErrors(issues)
          }
        } else {
          const ajvValidator = validator as ValidateFunction
          const ajvErrors = ajvValidator.errors
          if (ajvErrors && ajvErrors.length) {
            errors = getAjvInstance()?.ajvErrorsToFormErrors(
              ajvErrors,
              sectionData
            )
          }
        }

        Object.entries(errors).forEach(([errorPath, error]) => {
          const combinedPath = appendPath(normalizedPath, errorPath)
          sectionErrors[combinedPath] = error
        })
      })

      const hasSectionErrors = Object.keys(sectionErrors).length > 0
      const hasContextErrors =
        contextErrors && Object.keys(contextErrors).length > 0
      if (!hasSectionErrors && !hasContextErrors) {
        errorsRef.current = undefined
        return undefined
      }

      errorsRef.current = {
        ...(contextErrors ?? {}),
        ...(hasSectionErrors ? sectionErrors : {}),
      }

      return errorsRef.current
    },
    []
  )
  const revealError = useCallback((path: Path, hasError: boolean) => {
    const hadVisibleError = hasVisibleErrorRef.current.has(path)

    if (hasError) {
      hasVisibleErrorRef.current.set(path, hasError)
    } else {
      if (!hadVisibleError) {
        return undefined // stop here
      }

      hasVisibleErrorRef.current.delete(path)
    }

    forceUpdate() // Will rerender the whole form initially
  }, [])
  const submitStateRef = useRef<Partial<EventStateObject>>({})
  const setSubmitState = useCallback((state: EventStateObject) => {
    submitStateRef.current = { ...submitStateRef.current, ...state }
    forceUpdate()
  }, [])

  // - Progress
  const formStateRef = useRef<SubmitState>(undefined)
  const activeSubmitButtonIdRef = useRef<string>(undefined)
  const activeSubmitButtonIsNewRef = useRef(false)
  const keepPending = useRef(false)
  const setFormState = useCallback<ContextState['setFormState']>(
    (formState: SubmitState, options = {}) => {
      if (typeof options?.keepPending === 'boolean') {
        keepPending.current = options?.keepPending
      }
      formStateRef.current = formState
      forceUpdate()
    },
    []
  )
  const setActiveSubmitButtonId = useCallback<
    ContextState['setActiveSubmitButtonId']
  >((id) => {
    activeSubmitButtonIdRef.current = id
    activeSubmitButtonIsNewRef.current = true
    forceUpdate()
  }, [])

  // Only the submit button that started this submit shows its indicator
  const handleFormStatePending = useCallback(() => {
    if (!activeSubmitButtonIsNewRef.current) {
      activeSubmitButtonIdRef.current = undefined
    }
    activeSubmitButtonIsNewRef.current = false
  }, [])

  // - States (e.g. error) reported by fields, based on their direct validation rules
  const fieldErrorRef = useRef<Record<Path, Error>>({})
  const fieldStatusRef = useRef<Record<Path, EventStateObject>>({})
  const fieldStateRef = useRef<Record<Path, SubmitState>>({})
  const onSubmitContinueRef = useRef<(() => void) | null>(null)
  const submitContinuationCancelledRef = useRef(false)
  const validationVersionRef = useRef(0)
  const bumpValidationVersionRef = useRef<() => void>(() => null)

  // - Data
  // The server markup has no session data, so it may only be read after hydration
  const canUseDOM = useCanUseDOM({
    waitForHydration: Boolean(sessionStorageId),
  })
  const hasReadSessionDataRef = useRef(canUseDOM)
  const untransformedInitialData = useMemo<Data>(() => {
    if (sessionStorageId && canUseDOM) {
      const sessionData = readWebStorageJSON<Data>(
        'session',
        sessionStorageId
      )
      if (sessionData !== undefined) {
        return sessionData
      }
    }

    return data ?? defaultData
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Avoid triggering code that should only run initially
  }, [])
  const internalDataRef = useRef<Data>(untransformedInitialData)
  // Data created by updateDataValue, which is not shared with the consumer
  const ownDataRef = useRef(new WeakSet<object>())
  const isEmptyDataRef = useRef(false)
  const contextValueRef = useRef<ContextState>(undefined)
  const dataValueSubscribersRef = useRef<Map<Path, Set<() => void>>>(
    new Map()
  )

  const getDataValue = useCallback((path: Path) => {
    const data = internalDataRef.current

    if (path === '/') {
      return data
    }

    return pointer.has(data, path) ? pointer.get(data, path) : undefined
  }, [])

  const subscribeDataValue = useCallback(
    (path: Path, callback: () => void) => {
      let subscribers = dataValueSubscribersRef.current.get(path)

      if (!subscribers) {
        subscribers = new Set()
        dataValueSubscribersRef.current.set(path, subscribers)
      }

      subscribers.add(callback)

      return () => {
        subscribers.delete(callback)

        if (subscribers.size === 0) {
          dataValueSubscribersRef.current.delete(path)
        }
      }
    },
    []
  )

  const notifyDataValueSubscribers = useCallback((changedPath?: Path) => {
    dataValueSubscribersRef.current.forEach((subscribers, path) => {
      const shouldNotify =
        !changedPath ||
        changedPath === '/' ||
        path === '/' ||
        path === changedPath ||
        path.startsWith(`${changedPath}/`) ||
        changedPath.startsWith(`${path}/`)

      if (shouldNotify) {
        subscribers.forEach((callback) => callback())
      }
    })
  }, [])

  // - Validator
  type UnifiedValidator = {
    (value: unknown): boolean
    errors?: (
      | z.core.$ZodIssue
      | ErrorObject<string, Record<string, unknown>>
    )[]
  }

  type SectionSchemaEntry = {
    path: Path
    schema: Schema
    validator: UnifiedValidator
  }

  const ajvValidatorRef = useRef<UnifiedValidator>(undefined)
  const sectionSchemasRef = useRef<Map<symbol, SectionSchemaEntry>>(
    new Map()
  )
  const sectionSchemaPathsRef = useRef<Set<Path>>(new Set())

  // Create a unified validator that works with both AJV and Zod
  const createUnifiedValidator = useCallback(
    (schema: Schema): UnifiedValidator => {
      if (isZodSchema(schema)) {
        // Wrap Zod validator to match AJV interface
        const zodValidator = createZodValidator(schema)
        const unifiedValidator: UnifiedValidator = (value: unknown) => {
          const result = zodValidator(value)
          if (result === true) {
            return true
          } else {
            // Store the errors for later access
            unifiedValidator.errors = result.issues
            return false
          }
        }
        return unifiedValidator
      } else {
        return getAjvInstance()?.compile(schema)
      }
    },

    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  // Ensure the AJV/Zod validator is created synchronously when a schema is present
  // This avoids a timing window where validation runs before the validator exists
  useMemo(() => {
    if (schema) {
      ajvValidatorRef.current = createUnifiedValidator(schema)
    }
  }, [schema, createUnifiedValidator])

  const executeAjvValidator = useCallback(() => {
    if (!ajvValidatorRef.current) {
      // No schema-based validator. Assume data is valid.
      errorsRef.current = undefined
      return undefined // stop here
    }

    const validationResult = ajvValidatorRef.current(
      internalDataRef.current
    )

    if (!validationResult) {
      const errors = ajvValidatorRef.current.errors
      if (errors && Array.isArray(errors)) {
        // Check if these are Zod errors (they have a different structure)
        if (
          errors.length > 0 &&
          errors[0] &&
          typeof errors[0] === 'object' &&
          'code' in errors[0]
        ) {
          // These are Zod errors, convert them to FormErrors
          errorsRef.current = zodErrorsToFormErrors(
            errors as z.core.$ZodIssue[]
          )
        } else {
          // These are AJV errors, use the existing conversion
          errorsRef.current = getAjvInstance()?.ajvErrorsToFormErrors(
            errors as ErrorObject<string, Record<string, unknown>>[],
            internalDataRef.current
          )
        }
        return errorsRef.current
      }
      errorsRef.current = undefined
      return undefined // stop here
    }

    errorsRef.current = undefined
    return undefined // stop here
  }, [])
  const validateData = useCallback(() => {
    const contextErrors = executeAjvValidator()
    executeSectionValidators(contextErrors)
    errorsSignatureRef.current = getErrorsSignature(errorsRef.current)

    if (
      errorsSignatureRef.current !== renderedErrorsSignatureRef.current
    ) {
      forceUpdate()
    }
  }, [executeAjvValidator, executeSectionValidators, forceUpdate])

  // - Error handling
  const hasDescendantError = useCallback((path: Path) => {
    // The trailing slash keeps "/foo" from matching siblings like "/fooBar"
    const prefix = path.endsWith('/') ? path : `${path}/`
    return Object.entries(errorsRef.current ?? {}).some(
      ([errorPath, error]) => {
        return error instanceof Error && errorPath.startsWith(prefix)
      }
    )
  }, [])
  const checkFieldStateFor = useCallback(
    (path: Path, state: SubmitState) => {
      return Boolean(
        state === 'error'
          ? errorsRef.current?.[path] instanceof Error ||
              fieldErrorRef.current[path] instanceof Error ||
              (mountedFieldsRef.current.get(path)?.includeItemErrors &&
                hasDescendantError(path))
          : fieldStateRef.current[path] === state
      )
    },
    [hasDescendantError]
  )
  const hasFieldState = useCallback(
    (state: SubmitState) => {
      return Array.from(mountedFieldsRef.current.entries()).some(
        ([path, item]) => {
          return item.isMounted && checkFieldStateFor(path, state)
        }
      )
    },
    [checkFieldStateFor]
  )
  const hasFieldError: ContextState['hasFieldError'] = useCallback(
    (path, { withDescendants = false } = {}) => {
      // The trailing slash keeps "/foo" from matching siblings like "/fooBar"
      const prefix = path?.endsWith('/') ? path : `${path}/`

      if (
        withDescendants &&
        Object.entries(errorsRef.current ?? {}).some(
          ([errorPath, error]) => {
            return (
              error instanceof Error &&
              (errorPath === path || errorPath.startsWith(prefix))
            )
          }
        )
      ) {
        return true
      }

      return Array.from(mountedFieldsRef.current.entries()).some(
        ([p, item]) => {
          return (
            item.isMounted &&
            (p === path || (withDescendants && p.startsWith(prefix))) &&
            checkFieldStateFor(p, 'error')
          )
        }
      )
    },
    [checkFieldStateFor]
  )
  const hasErrors = useCallback(() => {
    return hasFieldState('error')
  }, [hasFieldState])

  /**
   * Sets the error state for a specific path
   */
  const setFieldError: ContextState['setFieldError'] = useCallback(
    (path, error) => {
      if (error) {
        fieldErrorRef.current[path] = error
      } else {
        const sharedError = fieldStatusRef.current[path]?.error
        if (sharedError) {
          fieldErrorRef.current[path] = sharedError
        } else {
          delete fieldErrorRef.current[path]
        }
      }

      bumpValidationVersionRef.current()

      for (const item of fieldEventListenersRef.current) {
        const { path: listenerPath, type, callback } = item
        if (
          type === 'onSetFieldError' &&
          (!listenerPath || listenerPath === path)
        ) {
          callback()
        }
      }
    },
    []
  )

  /**
   * Sets the field state for a specific path
   */
  const setFieldState: ContextState['setFieldState'] = useCallback(
    (path, fieldState, { cancelPendingSubmit = false } = {}) => {
      if (cancelPendingSubmit) {
        submitContinuationCancelledRef.current = true
        onSubmitContinueRef.current = null
      }

      if (fieldState !== fieldStateRef.current[path]) {
        // The state for the target value was changed
        fieldStateRef.current[path] = fieldState
        forceUpdate()
        bumpValidationVersionRef.current()
      }
    },
    []
  )

  const getDataPathHandlerParameters = useCallback(
    (
      path: Path,
      data: Data = internalDataRef.current,
      fullData: Data = internalDataRef.current
    ): DataPathHandlerParameters => {
      const value = pointer.has(data, path)
        ? pointer.get(data, path)
        : undefined
      const { value: displayValue } =
        fieldDisplayValueRef.current[path] || {}
      const props = fieldInternalsRef.current[path]?.props || {}
      const label = props?.['label']
      const error = fieldErrorRef.current[path]

      return {
        path,
        value,
        displayValue,
        label,
        props,
        data: fullData,
        error,
      }
    },
    []
  )

  /**
   * Mutate the data set based on the filterData function
   */
  const mutateDataHandler = useCallback(
    (
      data: Data,
      handler: TransformData | FilterData,
      {
        remove = false,
        mutate = true,
        fireHandlerWhen = null,
        fullData = undefined,
        includeContainers = false,
      }: {
        remove?: boolean
        mutate?: boolean
        fireHandlerWhen?: (params: { type: unknown }) => boolean
        fullData?: Data
        includeContainers?: boolean
      } = {}
    ) => {
      const freshData = {} as Data
      const mutateEntry = (path: Path, result: boolean | unknown) => {
        if (remove) {
          if (result === false) {
            data = structuredClone(data)
            pointer.remove(data, path)
          }
        } else {
          if (typeof result !== 'undefined') {
            if (mutate) {
              data = structuredClone(data)
              pointer.set(data, path, result)
            } else {
              pointer.set(freshData, path, result)
            }
          }
        }
      }

      if (typeof handler === 'function') {
        const sourceData = data
        const run = (path) => {
          const { type } = fieldDisplayValueRef.current[path] || {}
          if (fireHandlerWhen?.({ type }) !== false) {
            const result = handler(
              getDataPathHandlerParameters(path, data, fullData)
            )
            mutateEntry(path, result)
          }
        }

        if (!includeContainers) {
          // Keep the existing field-first order for edits and output.
          for (const path in fieldInternalsRef.current) {
            if (pointer.has(data, path)) {
              run(path)
            }
          }
        }

        pointer.walk(
          sourceData,
          (_, path) => {
            if (
              includeContainers ||
              fieldInternalsRef.current[path] === undefined
            ) {
              run(path)
            }
          },
          undefined,
          { includeContainers }
        )

        if (!mutate) {
          return freshData
        }

        return data
      } else if (handler) {
        const runFilter = ({ path, condition }) => {
          const exists = pointer.has(data, path)
          if (exists) {
            const result =
              typeof condition === 'function'
                ? condition(getDataPathHandlerParameters(path, data))
                : condition
            mutateEntry(path, result)
          }
        }

        const wildcardPaths = []

        Object.entries(handler).forEach(([path, condition]) => {
          if (path.includes('*')) {
            const parts = path.split(/\/\*/g)
            const exists = pointer.has(data, parts[0])
            if (exists) {
              const traverse = (
                subData: unknown,
                subPath: string,
                idx: number
              ) => {
                if (idx === parts.length - 1) {
                  wildcardPaths.push({ path: subPath, condition })
                  return undefined
                }
                const list = pointer.get(subData, subPath)
                if (Array.isArray(list)) {
                  list.forEach((_, i) => {
                    traverse(
                      list[i],
                      `${subPath}/${i}${parts[idx + 1]}`,
                      idx + 1
                    )
                  })
                }
              }
              traverse(data, parts[0], 0)
            }
          } else {
            runFilter({ path, condition })
          }
        })

        wildcardPaths.forEach(runFilter)

        return data
      }

      return data
    },
    [getDataPathHandlerParameters]
  )

  /**
   * Ensure only visible data is returned
   */
  const visibleDataHandler: VisibleDataHandler<Data> = useCallback(
    (data = internalDataRef.current, { keepPaths, removePaths } = {}) => {
      const visibleData = {} as Partial<Data>

      mountedFieldsRef.current.forEach((item, path) => {
        if (
          item &&
          item.isVisible !== false &&
          (item.isPreMounted !== false || item.wasStepChange === true) &&
          (removePaths ? !removePaths.includes(path) : true) &&
          pointer.has(data, path)
        ) {
          pointer.set(visibleData, path, pointer.get(data, path))
        }
      })

      if (keepPaths) {
        keepPaths.forEach((path) => {
          if (pointer.has(data, path)) {
            pointer.set(visibleData, path, pointer.get(data, path))
          }
        })
      }

      return visibleData
    },
    []
  )

  /**
   * Filter the data set based on the filterData function
   */
  const filterDataHandler = useCallback(
    (data: Data, filter: FilterData) => {
      if (filter) {
        return mutateDataHandler(data, filter, { remove: true })
      }

      return data
    },
    [mutateDataHandler]
  )

  const filterData = useCallback(
    (filter: FilterData, data = internalDataRef.current) => {
      return filterDataHandler(data, filter)
    },
    [filterDataHandler]
  )

  const fieldDisplayValueRef: ContextState['fieldDisplayValueRef'] =
    useRef({})

  const fieldConnectionsRef = useRef<
    Record<Path, Record<string, unknown>>
  >({})
  const setFieldConnection = useCallback(
    (path: Path, connections: Record<string, unknown>) => {
      fieldConnectionsRef.current[path] = connections
    },
    []
  )

  const fieldInternalsRef = useRef<FieldInternalsRef>({})

  // Paths of password-like and card fields, kept out of session storage.
  // A path stays in here, so a revealed password (type="text") is still covered.
  const credentialPathsRef = useRef<Set<Path>>(new Set())

  const setFieldInternals: ContextState['setFieldInternals'] = useCallback(
    (path, internals) => {
      fieldInternalsRef.current[path] = Object.assign(
        fieldInternalsRef.current[path] || {},
        internals
      )
      if (isPath(path) && isCredentialField(internals?.props)) {
        credentialPathsRef.current.add(path)
      }
    },
    []
  )

  const valueInternalsRef = useRef<ValueInternalsRef>({})
  const setValueInternals = useCallback(
    (path: Path, props: ValueProps) => {
      valueInternalsRef.current[path] = Object.assign(
        valueInternalsRef.current[path] || {},
        { props }
      )
    },
    []
  )

  const hasFieldWithAsyncValidator = useCallback(() => {
    for (const path in fieldInternalsRef.current) {
      const fieldInternals = fieldInternalsRef.current[path] || {}
      const { enableAsyncMode, props } = fieldInternals
      if (
        enableAsyncMode ||
        hasAsyncValidatorBehavior(props?.onChangeValidator) ||
        hasAsyncValidatorBehavior(props?.onBlurValidator)
      ) {
        return true
      }
    }

    return false
  }, [])

  const transformInputData = useCallback(
    (data: Data) =>
      transformIn && data !== undefined
        ? mutateDataHandler(data, transformIn, {
            fullData: data,
            includeContainers: true,
          })
        : data,
    [mutateDataHandler, transformIn]
  )

  const initialData = useMemo<Data>(() => {
    return transformInputData(untransformedInitialData)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Avoid triggering code that should only run initially
  }, [])
  if (internalDataRef.current === untransformedInitialData) {
    internalDataRef.current = initialData
  }

  // - Shared state
  // Pre-seed the shared store synchronously so that child components (e.g.
  // Form.useData consumers rendered inside this Provider) see the data on
  // their very first render. This avoids a "torn snapshot" re-render that
  // useSyncExternalStore would otherwise schedule when the store is empty
  // but the Provider already knows the data.
  // preSeedSharedState is used instead of createSharedState so that
  // hadInitialData stays false, allowing Form.useData(..., initialData) calls
  // to still merge their own initialData via useMountEffect.
  if (id && initialData !== undefined) {
    preSeedSharedState<Data>(id, initialData, sharedStateStore)
  }
  const sharedData = useSharedState<Data>(id, undefined, undefined, {
    store: sharedStateStore,
  })
  const sharedAttachments = id
    ? createSharedState<SharedAttachments<Data>>(
        createReferenceKey(id, 'attachments', sharedStateStore),
        undefined,
        sharedStateStore
      )
    : null
  // Use createSharedState (non-reactive) instead of useSharedState here
  // because the Provider only writes to this store during render.
  // Using useSharedState (which subscribes via useSyncExternalStore)
  // would cause an infinite loop: the render-phase write updates the
  // snapshot, useSyncExternalStore detects the change, and forces a
  // re-render — repeatedly.
  const sharedDataContext = id
    ? createSharedState<ContextState>(
        createReferenceKey(id, 'data-context', sharedStateStore),
        undefined,
        sharedStateStore
      )
    : null

  const setSharedData = sharedData.set
  const extendSharedData = sharedData.extend
  const extendAttachment = sharedAttachments?.extend
  const bumpValidationPendingRef = useRef(false)
  bumpValidationVersionRef.current = () => {
    if (id) {
      validationVersionRef.current += 1

      if (!bumpValidationPendingRef.current) {
        bumpValidationPendingRef.current = true
        const schedule =
          typeof queueMicrotask === 'function'
            ? queueMicrotask
            : (callback: () => void) => Promise.resolve().then(callback)

        schedule(() => {
          bumpValidationPendingRef.current = false
          extendAttachment?.(
            { validationVersion: validationVersionRef.current },
            { preventSyncOfSameInstance: true }
          )
        })
      }
    }
  }
  const hasHydratedFieldErrorRef = useRef(false)

  if (!hasHydratedFieldErrorRef.current) {
    const sharedFieldErrorRef = sharedAttachments?.data?.fieldErrorRef
    const sharedFieldStatusRef = sharedAttachments?.data?.fieldStatusRef
    if (sharedFieldErrorRef?.current) {
      fieldErrorRef.current = sharedFieldErrorRef.current
    }
    if (sharedFieldStatusRef?.current) {
      fieldStatusRef.current = sharedFieldStatusRef.current
    }
    hasHydratedFieldErrorRef.current = true
  }

  const cacheRef = useRef({
    data,
    schema,
    shared: sharedData.data,
  })

  const internalData = useMemo(() => {
    // NB: With useSyncExternalStore in useSharedState, sharedData.data is available
    // from the first render via the getSnapshot function, so we no longer need to
    // call update during render (which would cause "setState while rendering" warnings).

    // Merge both internal data and the shared state, if both were given
    if (
      id &&
      initialData &&
      sharedData.data &&
      cacheRef.current.shared === sharedData.data &&
      internalDataRef.current === initialData &&
      typeof internalDataRef.current === 'object'
    ) {
      return {
        ...internalDataRef.current,
        ...(sharedData.data || {}),
      }
    }

    // Use shared state if no initial and initial data, and the shared state exists
    if (
      id &&
      !initialData &&
      !internalDataRef.current &&
      sharedData.data &&
      cacheRef.current.shared === sharedData.data
    ) {
      return sharedData.data
    }

    // Merge the internal data with the shared state, if the shared was updated and not the same as internal data
    if (
      id &&
      sharedData.data &&
      cacheRef.current.shared !== sharedData.data &&
      sharedData.data !== internalDataRef.current &&
      typeof internalDataRef.current === 'object'
    ) {
      cacheRef.current.shared = sharedData.data

      if (isEmptyDataRef.current) {
        return (
          Array.isArray(internalDataRef.current) ? [] : clearedData
        ) as Data
      }

      return {
        ...internalDataRef.current,
        ...(sharedData.data || {}),
      }
    }

    // When external data has changed, update the internal data
    if (data !== cacheRef.current.data) {
      const hasChanged = !shallowEqual(data, cacheRef.current.data)
      cacheRef.current.data = data

      // Controlled forms can pass the same data back from onChange.
      if (hasChanged && data !== internalDataRef.current) {
        return transformInputData(data)
      }
    }

    return internalDataRef.current
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Only react to data changes, not to a new "transformIn" function
  }, [id, initialData, sharedData, data])

  internalDataRef.current =
    props.path && pointer.has(internalData, props.path)
      ? pointer.get(internalData, props.path)
      : internalData

  const clearData = useCallback(() => {
    isEmptyDataRef.current = true
    internalDataRef.current = ((typeof emptyData === 'function'
      ? emptyData(internalDataRef.current)
      : emptyData) ??
      (Array.isArray(internalDataRef.current) ? [] : clearedData)) as Data

    notifyDataValueSubscribers()

    if (id) {
      setSharedData(internalDataRef.current)
    }

    forceUpdate()
    onClear?.()

    requestAnimationFrame?.(() => {
      isEmptyDataRef.current = false
    }) // Delay so the field validation error message are not shown
  }, [emptyData, id, notifyDataValueSubscribers, onClear, setSharedData])

  // Use layout effect to run validation when internal data has changed,
  // This makes it possible for Iterate.Array to set a new data value before the validation is run.
  useLayoutEffect(() => {
    const hasNoErrors = errorsRef.current === undefined

    const contextErrors = executeAjvValidator()
    executeSectionValidators(contextErrors)
    errorsSignatureRef.current = getErrorsSignature(errorsRef.current)

    if (hasNoErrors && errorsRef.current !== undefined) {
      forceUpdate()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    internalDataRef.current,
    executeAjvValidator,
    executeSectionValidators,
  ]) // run validation when internal data has changed

  const registerSectionSchema = useCallback(
    (registration: SectionSchemaRegistration) => {
      const normalizedPath =
        registration.path && registration.path !== '/'
          ? registration.path
          : '/'
      const validator = createUnifiedValidator(registration.schema)

      sectionSchemasRef.current.set(registration.id, {
        path: normalizedPath,
        schema: registration.schema,
        validator,
      })
      sectionSchemaPathsRef.current.add(normalizedPath)

      validateData()

      return () => {
        const entry = sectionSchemasRef.current.get(registration.id)
        if (!entry) {
          return undefined // stop here
        }

        sectionSchemasRef.current.delete(registration.id)
        const stillUsesPath = Array.from(
          sectionSchemasRef.current.values()
        ).some((item) => item.path === entry.path)
        if (!stillUsesPath) {
          sectionSchemaPathsRef.current.delete(entry.path)
        }

        validateData()
      }
    },
    [createUnifiedValidator, validateData]
  )

  const storeInSession = useMemo(() => {
    return debounce(
      () => {
        const data = internalDataRef.current
        const credentialPaths = credentialPathsRef.current

        let dataToStore = data
        if (credentialPaths.size > 0 && data && typeof data === 'object') {
          dataToStore = JSON.parse(JSON.stringify(data))
          const paths = Array.from(credentialPaths).flatMap((path) =>
            resolveWildcardPath(dataToStore, path)
          )
          paths.forEach((path) => {
            if (pointer.has(dataToStore, path)) {
              const tokens = pointer.parse(path)
              const parent = pointer.get(dataToStore, tokens.slice(0, -1))
              if (Array.isArray(parent)) {
                pointer.set(dataToStore, path, null)
              } else {
                pointer.remove(dataToStore, path)
              }
            }
          })
        }

        getWebStorage('session')?.setItem(
          sessionStorageId,
          JSON.stringify(dataToStore)
        )
      },
      process.env.NODE_ENV === 'test' ? 1 : 800
    )
  }, [sessionStorageId])

  const setData: ContextState['setData'] = useCallback(
    (newData: Data, { preventUpdate = false } = {}) => {
      // - Mutate the data context
      if (transformIn) {
        newData = mutateDataHandler(newData, transformIn)
      }

      internalDataRef.current = newData
      if (contextValueRef.current) {
        contextValueRef.current.data = newData
      }

      if (id) {
        // Will ensure that Form.getData() gets the correct data
        extendSharedData(newData, { preventSyncOfSameInstance: true })
      }

      if (sessionStorageId && typeof window !== 'undefined') {
        storeInSession()
      }

      if (!preventUpdate) {
        notifyDataValueSubscribers()
        forceUpdate() // Will rerender the whole form initially
      }
    },
    [
      extendSharedData,
      id,
      mutateDataHandler,
      notifyDataValueSubscribers,
      sessionStorageId,
      storeInSession,
      transformIn,
    ]
  )

  /**
   * Update the data set
   */
  const updateDataValue: ContextState['updateDataValue'] = useCallback(
    (path, value, { preventUpdate } = {}) => {
      if (!path) {
        return undefined
      }

      const existingData = internalDataRef.current
      const hadValue =
        path === '/'
          ? existingData !== undefined
          : pointer.has(existingData, path)
      const givenData = (
        path === '/'
          ? // When setting the root of the data, the whole data set should be the new value
            value
          : // For sub paths, use the existing data set (or empty array/object), but modify it below (since pointer.set is not immutable)
            (internalDataRef.current ??
            (path.match(isArrayJsonPointer) ? [] : {}))
      ) as Data

      // Copy the consumer's data once. After that, only copy the containers
      // along the path, so unchanged values keep their references.
      // Update the data even if it contains errors. Submit/SubmitRequest will be called accordingly
      const newData =
        (path !== '/' && ownDataRef.current.has(givenData)
          ? copyContainersAlongPath(givenData, path)
          : undefined) ?? cloneData(givenData)

      if (path !== '/') {
        pointer.set(newData, path, value)
      }

      if (newData !== givenData && isPlainContainer(newData)) {
        ownDataRef.current.add(newData)
      }

      setData(newData, { preventUpdate: true })

      if (!preventUpdate) {
        notifyDataValueSubscribers(transformIn ? undefined : path)

        if (
          path === '/' ||
          !hadValue ||
          (isPath(countryCode) &&
            (path === countryCode ||
              path.startsWith(`${countryCode}/`) ||
              countryCode.startsWith(`${path}/`)))
        ) {
          forceUpdate()
        } else {
          validateData()
        }
      }

      onUpdateDataValue?.(path, value, { preventUpdate })
    },
    [
      countryCode,
      forceUpdate,
      notifyDataValueSubscribers,
      onUpdateDataValue,
      setData,
      transformIn,
      validateData,
    ]
  )

  /**
   * Update the data set on user interaction (unvalidated)
   */
  const handlePathChangeUnvalidated: ContextState['handlePathChangeUnvalidated'] =
    useCallback(
      async (path, value, options) => {
        if (!path) {
          return null
        }

        updateDataValue(path, value, options)

        if (isAsync(onPathChange)) {
          await onPathChange?.(path, value)
        } else {
          onPathChange?.(path, value)
        }

        for (const itm of fieldEventListenersRef.current) {
          if (itm.type === 'onPathChange' && itm.path === path) {
            const { callback } = itm
            if (isAsync(callback)) {
              await callback({ value })
            } else {
              callback({ value })
            }
          }
        }
      },
      [onPathChange, updateDataValue]
    )

  /**
   * Update the data set on user interaction
   */
  const handlePathChange: ContextState['handlePathChange'] = useCallback(
    async (path, value = '_undefined_') => {
      if (!path) {
        return null
      }

      if (value !== '_undefined_') {
        handlePathChangeUnvalidated(path, value)
      }

      showAllErrorsRef.current = false

      validateData()

      if (showGlobalStatusRef.current && !hasErrors()) {
        showGlobalStatusRef.current = false
      }

      const data = internalDataRef.current as Data
      const options = { filterData }
      const transformedData = transformOut
        ? mutateDataHandler(data, transformOut)
        : data

      for (const { callback: cb } of changeHandlerStackRef.current) {
        if (isAsync(onChange)) {
          await cb(transformedData, options)
        } else {
          cb(transformedData, options)
        }
      }

      if (isAsync(onChange)) {
        return await onChange(transformedData, options)
      }

      return onChange?.(transformedData, options)
    },
    [
      filterData,
      handlePathChangeUnvalidated,
      hasErrors,
      mutateDataHandler,
      onChange,
      transformOut,
      validateData,
    ]
  )

  const changeHandlerStackRef = useRef<
    Array<{ callback: OnChange<Data>; order: number }>
  >([])
  const addOnChangeHandler = useCallback(
    (callback: OnChange<Data>, order = Number.MAX_SAFE_INTEGER) => {
      const exists = changeHandlerStackRef.current.some((handler) => {
        return callback === handler.callback
      })
      if (!exists) {
        changeHandlerStackRef.current = [
          ...changeHandlerStackRef.current,
          { callback, order },
        ].sort((a, b) => a.order - b.order)
      }

      return () => {
        changeHandlerStackRef.current =
          changeHandlerStackRef.current.filter(
            (handler) => handler.callback !== callback
          )
      }
    },
    []
  )

  // - Mounted fields
  const setMountedFieldState = useCallback(
    (path: Path, state: MountState) => {
      const currentState = mountedFieldsRef.current.get(path) || {}
      mountedFieldsRef.current.set(path, {
        ...currentState,
        ...state,
      })

      const hasChanges = (
        Object.keys(state) as Array<keyof MountState>
      ).some((key) => {
        return currentState[key] !== state[key]
      })
      if (hasChanges) {
        Promise.resolve().then(() => {
          bumpValidationVersionRef.current()
        })

        for (const itm of fieldEventListenersRef.current) {
          if (
            itm.type === 'onSetMountedFieldState' &&
            (!itm.path || itm.path === path)
          ) {
            const { callback } = itm
            callback({ path, state })
          }
        }
      }

      for (const itm of fieldEventListenersRef.current) {
        if (itm.type === 'onMount' && itm.path === path) {
          const { callback } = itm
          callback()
        }
      }
    },
    []
  )

  // - Features
  const scrollToTop = useCallback(() => {
    if (typeof window !== 'undefined') {
      window?.scrollTo?.({ top: 0, behavior: 'smooth' })
    }
  }, [])

  /**
   * Resolves a callback result into an EventStateObject.
   * Handles Error instances (returned or thrown) and casts valid results.
   */
  const resolveStateResult = useCallback(
    async (
      fn: () =>
        | EventReturnWithStateObject
        | void
        | Promise<EventReturnWithStateObject | void>
    ): Promise<EventStateObject | undefined> => {
      try {
        const result = await fn()

        if (result instanceof Error) {
          throw result
        }

        return result as EventStateObject | undefined
      } catch (error) {
        return { error: error as Error }
      }
    },
    []
  )

  /**
   * Applies submit state (error/warning/info/customStatus) from a result object.
   */
  const applySubmitState = useCallback(
    (result: EventStateObject | undefined) => {
      if (
        result?.error ||
        result?.warning ||
        result?.info ||
        result?.customStatus
      ) {
        setSubmitState(result)
      }
    },
    [setSubmitState]
  )

  /**
   * Shared logic dedicated to submit the whole form
   */
  const handleSubmitCall = useCallback<ContextState['handleSubmitCall']>(
    async (args) => {
      const {
        onSubmit,
        enableAsyncBehavior,
        skipFieldValidation,
        skipErrorCheck,
      } = args

      if (!skipFieldValidation) {
        submitContinuationCancelledRef.current = false
      }

      setSubmitState({
        error: undefined,
        warning: undefined,
        info: undefined,
        customStatus: undefined,
      })

      const shouldEnableAsyncBehavior = (hasAsyncValidator: boolean) =>
        (skipErrorCheck
          ? enableAsyncBehavior
          : // Don't enable async behavior if we have errors, but when we have a pending state
            !hasErrors() || hasFieldState('pending')) &&
        (enableAsyncBehavior || hasAsyncValidator)

      const hadAsyncValidator = hasFieldWithAsyncValidator()
      let asyncBehaviorIsEnabled =
        shouldEnableAsyncBehavior(hadAsyncValidator)

      if (asyncBehaviorIsEnabled) {
        setFormState('pending')
      }

      // Just call the submit listeners "once", and not on the retry/recall
      if (!skipFieldValidation) {
        for (const item of fieldEventListenersRef.current) {
          const { path, type, callback } = item
          if (
            type === 'onSubmitCall' &&
            mountedFieldsRef.current.get(path)?.isMounted
          ) {
            // Call all submit listener callbacks (e.g. to validate fields)
            if (asyncBehaviorIsEnabled) {
              await callback()
            } else {
              callback()
            }
          }
        }
      }

      if (!mountedRef.current) {
        return undefined
      }

      // A validator can reveal its async behavior only after it has been called.
      if (
        !asyncBehaviorIsEnabled &&
        !hadAsyncValidator &&
        shouldEnableAsyncBehavior(hasFieldWithAsyncValidator())
      ) {
        asyncBehaviorIsEnabled = true
        setFormState('pending')
      }

      let result: EventStateObject | undefined

      if (
        !(skipErrorCheck ? false : hasErrors()) &&
        !hasFieldState('pending') &&
        (skipFieldValidation ? true : !hasFieldState('error'))
      ) {
        result = await resolveStateResult(async () => {
          if (isolate) {
            // Notify listeners before committing isolated data
            for (const item of fieldEventListenersRef.current) {
              const { type, callback } = item
              if (type === 'onBeforeCommit') {
                callback()
              }
            }
            const commitResult = await onCommit?.(
              internalDataRef.current,
              {
                clearData,
              }
            )

            // Notify listeners after committing isolated data
            for (const item of fieldEventListenersRef.current) {
              const { type, callback } = item
              if (type === 'onAfterCommit') {
                callback()
              }
            }

            return commitResult
          } else {
            return await onSubmit()
          }
        })

        if (asyncBehaviorIsEnabled) {
          if (result?.error) {
            setFormState('abort')
          } else if (keepPending.current !== true) {
            setFormState('complete')
          }
        }

        // Force the state to be set by a custom status
        if (result?.['status']) {
          setFormState(result?.['status'])
        }

        applySubmitState(result)
      } else {
        if (asyncBehaviorIsEnabled) {
          // Because we buffer the "revealError" in the useFieldProps hook,
          // we need to wait for the next frame before we continue and call "setShowAllErrors".
          await new Promise((resolve) =>
            window.requestAnimationFrame(resolve)
          )

          setFormState(undefined)

          if (
            !skipFieldValidation &&
            !submitContinuationCancelledRef.current
          ) {
            // Add an event listener to continue the submit after the pending state is resolved
            onSubmitContinueRef.current = () => {
              window.requestAnimationFrame(() => {
                // Do not call the validators again,
                // because we already did it in the first call
                // If they are async, we wait for them to finish anyway
                handleSubmitCall({ ...args, skipFieldValidation: true })
              })
            }
          }
        } else {
          // A submit stopped by errors does not keep the indicator on its button
          activeSubmitButtonIsNewRef.current = false
        }

        setShowAllErrors(true)

        const submitRequestResult = await resolveStateResult(() =>
          onSubmitRequest?.({
            getErrors: () =>
              Object.keys(fieldErrorRef.current)
                .map((path) => {
                  return getDataPathHandlerParameters(path)
                })
                .filter(({ error }) => error),
          })
        )

        applySubmitState(submitRequestResult)

        if (submitRequestResult) {
          result = submitRequestResult
        }

        for (const itm of fieldEventListenersRef.current) {
          if (itm.type === 'onSubmitRequest') {
            itm.callback()
          }
        }
      }

      return result
    },
    [
      applySubmitState,
      clearData,
      getDataPathHandlerParameters,
      hasErrors,
      hasFieldState,
      hasFieldWithAsyncValidator,
      isolate,
      onCommit,
      onSubmitRequest,
      resolveStateResult,
      setFormState,
      setShowAllErrors,
    ]
  )

  const getSubmitData = useCallback(() => {
    // - Mutate the data context
    const data = internalDataRef.current
    const mutatedData = transformOut
      ? mutateDataHandler(data, transformOut)
      : data

    const filteredData = mutatedData

    return filteredData
  }, [mutateDataHandler, transformOut])

  const getSubmitParams = useCallback(() => {
    const reduceToVisibleFields: VisibleDataHandler<Data> = (
      data,
      options
    ) => {
      return visibleDataHandler(
        transformOut ? mutateDataHandler(data, transformOut) : data,
        options
      )
    }

    const transformData = (data: Data, handler: TransformData) => {
      return mutateDataHandler(data, handler, {
        mutate: false,
        fireHandlerWhen: ({ type }) => type === 'field',
      })
    }

    const formElement = formElementRef.current
    const params: OnSubmitParams<Data> = {
      filterData,
      reduceToVisibleFields,
      transformData,
      resetForm: () => {
        formElement?.reset?.()

        if (sessionStorageId) {
          getWebStorage('session')?.removeItem(sessionStorageId)
        }

        forceUpdate() // in order to fill "empty fields" again with their internal states
      },
      clearData,
    }

    return params
  }, [
    clearData,
    filterData,
    mutateDataHandler,
    sessionStorageId,
    transformOut,
    visibleDataHandler,
  ])

  /**
   * Request to submit the whole form
   */
  const handleSubmit = useCallback<
    ContextState['handleSubmit']
  >(async () => {
    for (const item of fieldEventListenersRef.current) {
      const { type, callback } = item
      if (type === 'onBeforeSubmit') {
        callback()
      }
    }

    return await handleSubmitCall({
      enableAsyncBehavior: isAsync(onSubmit),
      onSubmit: async () => {
        let stop = false
        const preventSubmit = () => (stop = true)
        for (const item of fieldEventListenersRef.current) {
          const { type, callback } = item
          if (type === 'onSubmit') {
            if (isAsync(callback)) {
              await callback({ preventSubmit })
            } else {
              callback({ preventSubmit })
            }
          }
        }
        if (stop) {
          return undefined // stop here
        }

        const data = getSubmitData()
        const options = getSubmitParams()
        // eslint-disable-next-line no-useless-assignment -- result is assigned conditionally below
        let result: OnSubmitReturn = undefined

        if (isAsync(onSubmit)) {
          result = await onSubmit(data, options)
        } else {
          result = onSubmit?.(data, options)
        }

        const hasError =
          result instanceof Error ||
          Boolean((result as EventStateObject | undefined)?.error)

        if (!hasError) {
          const completeResult = await onSubmitComplete?.(data, result)
          if (completeResult) {
            result =
              result && Object.keys(result).length > 0
                ? { ...result, ...completeResult }
                : completeResult
          }
        }

        if (
          sessionStorageId &&
          !(result instanceof Error) &&
          !(result as EventStateObject | undefined)?.error
        ) {
          storeInSession.cancel()
          getWebStorage('session')?.removeItem(sessionStorageId)
        }

        if (scrollTopOnSubmit) {
          scrollToTop()
        }

        return result
      },
    })
  }, [
    getSubmitData,
    getSubmitParams,
    handleSubmitCall,
    onSubmit,
    onSubmitComplete,
    scrollToTop,
    scrollTopOnSubmit,
    sessionStorageId,
    storeInSession,
  ])

  // Collect listeners to be called during form submit
  const fieldEventListenersRef = useRef<Array<EventListenerCall>>([])
  const setFieldEventListener = useCallback(
    (
      path: EventListenerCall['path'],
      type: EventListenerCall['type'],
      callback: EventListenerCall['callback'],
      { remove = false } = {}
    ) => {
      fieldEventListenersRef.current =
        fieldEventListenersRef.current.filter(
          ({ path: p, type: t, callback: c }) => {
            return !(p === path && t === type && c === callback)
          }
        )
      if (!remove) {
        fieldEventListenersRef.current.push({ path, type, callback })
      }
    },
    []
  )

  // Handle unresolved field states during async submit
  if (!hasFieldState('pending')) {
    onSubmitContinueRef.current?.()
    onSubmitContinueRef.current = null
  }

  // Validator is created synchronously above; schema change handling is done below in useUpdateEffect
  useUpdateEffect(() => {
    if (schema && schema !== cacheRef.current.schema) {
      cacheRef.current.schema = schema
      ajvValidatorRef.current = createUnifiedValidator(schema)

      validateData()
      forceUpdate()
    }
  }, [schema, validateData, forceUpdate, createUnifiedValidator])

  const onTimeout = useCallback(() => {
    setFormState(undefined)
    setSubmitState({
      info: undefined,
      warning: undefined,
      error: undefined,
      customStatus: undefined,
    })
  }, [setFormState, setSubmitState])

  useLayoutEffect(() => {
    // Set the shared state, if initialData was given
    if (id) {
      if (initialData && !sharedData.data) {
        extendSharedData(initialData, { preventSyncOfSameInstance: true })
      }
    }
  }, [id, initialData, extendSharedData, sharedData.data])

  useLayoutEffect(() => {
    if (!canUseDOM || hasReadSessionDataRef.current) {
      return undefined // stop here
    }

    hasReadSessionDataRef.current = true

    const sessionData = sessionStorageId
      ? readWebStorageJSON<Data>('session', sessionStorageId)
      : undefined
    if (sessionData === undefined) {
      return undefined // stop here
    }

    internalDataRef.current = sessionData
    if (id) {
      setSharedData(sessionData, { preventSyncOfSameInstance: true })
    }

    notifyDataValueSubscribers()
    forceUpdate()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Only run once, after hydration
  }, [canUseDOM])

  // Sync shared state when the data prop content changes so that Form.useData
  // consumers outside the Provider stay in sync. Use set() instead of extend()
  // so that removed keys are cleaned up from the shared state.
  useLayoutEffect(() => {
    if (id && data !== undefined) {
      setSharedData(internalDataRef.current, {
        preventSyncOfSameInstance: true,
      })
    }
  }, [id, data, setSharedData])

  useLayoutEffect(() => {
    if (id) {
      extendAttachment?.(
        {
          visibleDataHandler,
          filterDataHandler,
          validationVersion: validationVersionRef.current,
          showAllErrors: showAllErrorsRef.current,
          hasErrors,
          hasFieldError,
          setShowAllErrors,
          setSubmitState,
          clearData,
          setData,
          updateDataValue,
          fieldConnectionsRef,
          fieldStatusRef,
          fieldErrorRef,
          internalDataRef,
        },
        { preventSyncOfSameInstance: true }
      )
    }
  }, [
    clearData,
    extendAttachment,
    filterDataHandler,
    hasErrors,
    hasFieldError,
    id,
    setData,
    setShowAllErrors,
    setSubmitState,
    updateDataValue,
    visibleDataHandler,
    showAllErrorsRef.current,
  ])

  const { bufferedFormState: formState } = useFormStatusBuffer({
    formState: formStateRef.current,
    waitFor: hasFieldState('pending'),
    minimumAsyncBehaviorTime,
    asyncSubmitTimeout,
    onTimeout,
    onPending: handleFormStatePending,
  })

  const submitState = submitStateRef.current
  const disabled =
    typeof rest?.['disabled'] === 'boolean'
      ? rest?.['disabled']
      : formState === 'pending'
        ? true
        : undefined
  const forceDisabled =
    typeof rest?.['disabled'] !== 'boolean' && formState === 'pending'
  const contextErrorMessages =
    errorMessages?.[locale ?? sharedLocale] || errorMessages

  const getSourceValue = useCallback(
    <Return extends string>(value: PathStrict | unknown): Return => {
      const data = internalDataRef.current
      if (isPath(value) && pointer.has(data, value)) {
        return pointer.get(data, value) as unknown as Return
      }
      return value as Return
    },
    []
  )

  const contextValue: ContextState = {
    /** Method */
    handlePathChange,
    handlePathChangeUnvalidated,
    handleSubmit,
    setMountedFieldState,
    handleSubmitCall,
    setFormState,
    setSubmitState,
    setShowAllErrors,
    revealError,
    setFieldEventListener,
    setFieldState,
    setFieldError,
    setFieldConnection,
    setFieldInternals,
    setValueInternals,
    hasErrors,
    hasFieldError,
    hasFieldState,
    hasFieldWithAsyncValidator,
    validateData,
    updateDataValue,
    subscribeDataValue,
    getDataValue,
    setData,
    clearData,
    visibleDataHandler:
      visibleDataHandler as ContextState['visibleDataHandler'],
    filterDataHandler:
      filterDataHandler as ContextState['filterDataHandler'],
    getSubmitData,
    getSubmitParams: getSubmitParams as ContextState['getSubmitParams'],
    addOnChangeHandler,
    scrollToTop,
    registerSectionSchema,

    /** State handling */
    schema,
    disabled,
    required,
    formState,
    activeSubmitButtonId: activeSubmitButtonIdRef.current,
    submitState,
    setActiveSubmitButtonId,
    contextErrorMessages,
    hasContext: true,
    errors: errorsRef.current,
    showAllErrors: showAllErrorsRef.current,
    hasVisibleError: hasVisibleErrorRef.current.size > 0,
    addSetShowAllErrorsRef,
    fieldConnectionsRef,
    fieldDisplayValueRef,
    fieldInternalsRef,
    credentialPathsRef,
    valueInternalsRef,
    mountedFieldsRef,
    snapshotsRef,
    existingFieldsRef,
    formElementRef,
    isEmptyDataRef,
    fieldErrorRef,
    errorsRef,
    sectionSchemaPathsRef,
    getAjvInstance,
    countryCode: countryCode
      ? getSourceValue<CountryCode>(countryCode)
      : undefined,

    /** Additional */
    id,
    data: internalDataRef.current,
    internalDataRef,
    props: props as ContextState['props'],
    ...rest,
  }
  contextValueRef.current = contextValue
  renderedErrorsSignatureRef.current = errorsSignatureRef.current

  if (id) {
    sharedDataContext?.set(contextValue, { silent: true })
  }

  const show = Boolean(showAllErrorsRef.current)
  const showGlobalStatus = show || showGlobalStatusRef.current
  const resolvedLocale = locale || sharedLocale
  const customErrorSummaryTitle =
    translations?.[resolvedLocale]?.Field?.errorSummaryTitle
  const formStatusConfig = useMemo(() => {
    const status = showGlobalStatus
      ? GlobalStatusProvider.get(globalStatusId)
      : null
    return {
      globalStatus: {
        show: showGlobalStatus,
        id: globalStatusId,
        title:
          status?.stack[0]?.title ??
          customErrorSummaryTitle ??
          translation.errorSummaryTitle,
      },
    }
  }, [
    globalStatusId,
    showGlobalStatus,
    customErrorSummaryTitle,
    translation.errorSummaryTitle,
  ])

  return (
    <SharedStateScopeContext value={sharedStateStore}>
      <DataContext value={contextValue}>
        <DataContextRefContext value={contextValueRef}>
          <FieldPropsProvider
            FormStatus={formStatusConfig}
            forceDisabled={forceDisabled || undefined}
            formElement={disabled ? { disabled: true } : undefined}
            locale={locale ? locale : undefined}
            translations={translations ? translations : undefined}
            translationsLoader={
              translationsLoader ? translationsLoader : undefined
            }
            messageFormatter={
              messageFormatter ? messageFormatter : undefined
            }
          >
            {children}
          </FieldPropsProvider>
        </DataContextRefContext>
      </DataContext>
    </SharedStateScopeContext>
  )
}

type FormStatusBufferProps = {
  minimumAsyncBehaviorTime?: DataContextProviderProps<JsonObject>['minimumAsyncBehaviorTime']
  asyncSubmitTimeout?: DataContextProviderProps<JsonObject>['asyncSubmitTimeout']
  formState: ContextState['formState']
  waitFor: boolean
  onTimeout: () => void
  onPending: () => void
}

function useFormStatusBuffer(props: FormStatusBufferProps) {
  const {
    formState,
    waitFor,
    minimumAsyncBehaviorTime,
    asyncSubmitTimeout,
    onTimeout,
    onPending,
  } = props || {}

  const [, forceUpdate] = useReducer(() => ({}), {})
  const stateRef = useRef<SubmitState>(undefined)
  const nowRef = useRef<number | null>(null)
  const timeoutRef = useRef<{
    complete?: NodeJS.Timeout | null
    reset?: NodeJS.Timeout | null
    timeout?: NodeJS.Timeout | null
  }>({})

  const setState = useCallback((state: SubmitState) => {
    stateRef.current = state
    forceUpdate()
  }, [])

  const clear = useCallback(() => {
    for (const key in timeoutRef.current) {
      clearTimeout(timeoutRef.current[key])
    }
  }, [])

  const hadCompleteRef = useRef(false)
  const activeElementRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    // This offset is used to calculate the delay,
    // which ensures that the form state is displayed for at least minimumAsyncBehaviorTime duration.
    // If the form was 'pending' for less than minimumAsyncBehaviorTime,
    // the delay will be the remaining time to reach minimumAsyncBehaviorTime.
    const isTest = process.env.NODE_ENV === 'test'
    const minimum =
      minimumAsyncBehaviorTime ??
      // make it testable
      (isTest ? 1 : 1000)

    if (stateRef.current && formState === 'error') {
      clear()
      setState(undefined)
      return undefined
    }

    if (formState === 'abort') {
      clear()
      setState('abort')

      timeoutRef.current.reset = setTimeout(() => {
        nowRef.current = 0
        setState(undefined)
      }, minimum)
      return clear
    }

    if (formState === 'complete') {
      hadCompleteRef.current = true
    }

    if (formState === 'pending' && stateRef.current !== 'pending') {
      activeElementRef.current = document.activeElement as HTMLElement
      clear()
      nowRef.current = Date.now()
      hadCompleteRef.current = false
      onPending()
      setState('pending')
    } else if (
      stateRef.current === 'pending' &&
      // The submit is still running, even when the fields are done validating
      formState !== 'pending'
    ) {
      const offset = Math.max(Date.now() - nowRef.current)
      const delay = isTest ? minimum : Math.max(minimum - offset, 0)

      if (!waitFor) {
        timeoutRef.current.complete = setTimeout(() => {
          if (hadCompleteRef.current) {
            setState('complete')
          }
          window.requestAnimationFrame(() => {
            activeElementRef.current?.focus?.()
          })
        }, delay)

        timeoutRef.current.reset = setTimeout(() => {
          nowRef.current = 0
          setState(undefined)
          clear()
        }, delay + minimum)
      }
    }

    if (stateRef.current === 'pending') {
      timeoutRef.current.timeout = setTimeout(() => {
        clear()
        setState(undefined)
        onTimeout?.()
      }, asyncSubmitTimeout ?? DEFAULT_ASYNC_SUBMIT_TIMEOUT)
    }

    return clear
  }, [
    clear,
    minimumAsyncBehaviorTime,
    formState,
    setState,
    waitFor,
    asyncSubmitTimeout,
    onTimeout,
    onPending,
  ])

  return { bufferedFormState: stateRef.current }
}

export const clearedData = Object.freeze({})

const credentialAutoComplete =
  /(^|\s)(current-password|new-password|one-time-code|cc-number|cc-csc)(\s|$)/i

// Resolves a "*" token to every index of the array it points into,
// e.g. "/users/*/password" to "/users/0/password" and "/users/1/password".
// On an object, "*" is used as a normal key.
function resolveWildcardPath(data: unknown, path: Path): Array<Path> {
  let paths: Array<Array<string>> = [[]]
  for (const key of pointer.parse(path) as Array<string>) {
    paths = paths.flatMap((keys) => {
      if (key === '*') {
        const value =
          keys.length === 0
            ? data
            : pointer.has(data, keys)
              ? pointer.get(data, keys)
              : undefined
        if (Array.isArray(value)) {
          return value.map((_, index) => [...keys, String(index)])
        }
      }
      return [[...keys, key]]
    })
  }
  return paths.map((keys) => pointer.compile(keys) as Path)
}

function isCredentialField(props: unknown) {
  const { type, autoComplete } = (props ?? {}) as {
    type?: unknown
    autoComplete?: unknown
  }
  return (
    type === 'password' ||
    credentialAutoComplete.test(String(autoComplete ?? ''))
  )
}

/**
 * Shallow copies the root and every existing container along the given path,
 * so the path can be set without mutating the given data.
 * Returns undefined when the path contains objects that are not plain objects or arrays.
 */
function copyContainersAlongPath<T>(data: T, path: Path): T | undefined {
  if (!isPlainContainer(data)) {
    return undefined
  }

  const root = shallowCopy(data)
  const tokens = pointer.parse(path)

  let current = root
  for (let i = 0; i < tokens.length - 1; i++) {
    const token = tokens[i]
    if (!Object.prototype.hasOwnProperty.call(current, token)) {
      break
    }

    const child = current[token]
    if (!child || typeof child !== 'object') {
      break
    }
    if (!isPlainContainer(child)) {
      return undefined
    }

    current = current[token] = shallowCopy(child)
  }

  return root
}

/**
 * Deep clones the data. When it contains values that cannot be cloned, such as functions,
 * the plain objects and arrays are copied and those values are kept as they are.
 */
function cloneData<T>(data: T): T {
  try {
    return structuredClone(data)
  } catch (e) {
    if (Array.isArray(data)) {
      return data.map(cloneData) as T
    }
    if (isPlainContainer(data)) {
      return Object.fromEntries(
        Object.entries(data).map(([key, value]) => [key, cloneData(value)])
      ) as T
    }

    return data
  }
}

function shallowCopy<T>(value: T): T {
  return (Array.isArray(value) ? [...value] : { ...value }) as T
}

function isPlainContainer(value: unknown) {
  if (Array.isArray(value)) {
    return true
  }
  if (!value || typeof value !== 'object') {
    return false
  }

  const prototype = Object.getPrototypeOf(value)
  return prototype === Object.prototype || prototype === null
}

function getErrorsSignature(errors?: Record<Path, FormError>) {
  return JSON.stringify(
    Object.entries(errors ?? {}).map(([path, error]) => [
      path,
      error?.message,
      error?.ajvKeyword,
      error?.messageValues,
    ])
  )
}
