import { useCallback, useContext, useRef } from 'react'
import type { ReactNode } from 'react'
import { clsx } from 'clsx'
import Visibility from '../Visibility'
import DataContext from '../../DataContext/Context'
import type { SharedStateId } from '../../../../shared/helpers/useSharedState'
import {
  useSharedState,
  useSharedStateStore,
  createReferenceKey,
} from '../../../../shared/helpers/useSharedState'
import useMounted from '../../../../shared/helpers/useMounted'
import type { InfoOverlayContent } from './setContent'
import setContent from './setContent'
import {
  Button,
  Flex,
  HeightAnimation,
  Section,
} from '../../../../components'
import type { HeightAnimationAllProps } from '../../../../components/HeightAnimation'
import { P } from '../../../../elements'
import { useTranslation } from '../../hooks'
import MainHeading from '../MainHeading'
import SubmitButton from '../SubmitButton'
import withComponentMarkers from '../../../../shared/helpers/withComponentMarkers'

export type FormInfoOverlayProps = {
  /**
   * The content to show.
   * If not given, the children will be shown.
   * Can be `success`, `error` or a custom content.
   */
  content?: InfoOverlayContent
  /**
   * Will be called when the cancel button in the `error` content is clicked.
   */
  onCancel?: () => void

  /**
   * Texts and button settings for the `success` content. See the success object below.
   */
  success?: {
    title?: ReactNode
    description?: ReactNode
    buttonText?: ReactNode
    buttonHref?: string
    buttonClickHandler?: () => void
  }
  /**
   * Texts for the `error` content. See the error object below.
   */
  error?: {
    title?: ReactNode
    description?: ReactNode
    retryButton?: ReactNode
    cancelButton?: ReactNode
  }

  // Various props
  /**
   * Unique id for connecting with `Form.InfoOverlay.setContent`. Defaults to the `id` of the surrounding Form.Handler.
   */
  id?: SharedStateId
  /**
   * The content to show when `content` is not set.
   */
  children: ReactNode
  className?: string
}

function InfoOverlay(props: FormInfoOverlayProps) {
  const { id: idProp, formState } = useContext(DataContext)

  const {
    id = idProp,
    content: contentProp,
    success,
    error,
    onCancel,
    className,
    children,
    ...restProps
  } = props

  const store = useSharedStateStore()
  const { data } = useSharedState<{
    /**
     * The content to show. If not given, the children will be shown. Can be `success`, `error` or a custom content.
     */
    content?: InfoOverlayContent
  }>(
    id ? createReferenceKey(id, 'info-overlay', store) : undefined,
    undefined,
    undefined,
    { store }
  )
  const { content = contentProp } = data || {}

  const translations = useTranslation()
  const mountedRef = useMounted()
  const overlayRef = useRef<HTMLDivElement>(null)
  const onAnimationEnd: HeightAnimationAllProps['onAnimationEnd'] =
    useCallback(
      (state) => {
        if (mountedRef.current && state === 'opened') {
          overlayRef.current.focus?.()
        }
      },
      [mountedRef]
    )

  // To keep the content visible while hiding it with the HightAnimation
  const currentContentRef = useRef<InfoOverlayContent>(undefined)
  if (content) {
    currentContentRef.current = content
  }

  const onCancelHandler = useCallback(() => {
    if (id) {
      setContent(id, undefined)
    }
    onCancel?.()
  }, [id, onCancel])

  const childrenAreVisible =
    typeof content !== 'undefined' ? !(content === content) : undefined
  const statusContentIsVisible =
    typeof content !== 'undefined' ? content === content : false
  const status =
    typeof content === 'string' && !content.includes(' ')
      ? content
      : undefined

  let statusContent = content

  if (currentContentRef.current === 'success') {
    const tr = translations.InfoOverlaySuccess
    const {
      title,
      description,
      buttonText,
      buttonHref,
      buttonClickHandler,
    } = success || {}

    statusContent = (
      <Section
        variant="information"
        innerSpace={{ top: 'large', bottom: 'xx-large' }}
        {...restProps}
      >
        <Flex.Stack layoutEngine="css" gap="large">
          <MainHeading>{title ?? tr.title}</MainHeading>
          <P>{description ?? tr.description}</P>
          <Button
            href={buttonClickHandler ? undefined : (buttonHref ?? '/')}
            onClick={buttonClickHandler}
          >
            {buttonText ?? tr.buttonText}
          </Button>
        </Flex.Stack>
      </Section>
    )
  } else if (currentContentRef.current === 'error') {
    const tr = translations.InfoOverlayError
    const { title, description, cancelButton, retryButton } = error || {}

    statusContent = (
      <Section
        variant="transparent"
        innerSpace={{ top: 'large', bottom: 'xx-large' }}
        {...restProps}
      >
        <Flex.Stack layoutEngine="css" gap="large">
          <MainHeading>{title ?? tr.title}</MainHeading>
          <HeightAnimation>
            <P>
              {formState === 'pending'
                ? tr.retryingText
                : (description ?? tr.description)}
            </P>
          </HeightAnimation>
          <Flex.Horizontal layoutEngine="css">
            <Button variant="secondary" onClick={onCancelHandler}>
              {cancelButton ?? tr.cancelButton}
            </Button>
            <SubmitButton>{retryButton ?? tr.retryButton}</SubmitButton>
          </Flex.Horizontal>
        </Flex.Stack>
      </Section>
    )
  }

  return (
    <div
      className={clsx(
        'dnb-forms-info-overlay',
        status && `dnb-forms-info-overlay--${status}`,
        'dnb-no-focus',
        className
      )}
      tabIndex={-1}
      ref={overlayRef}
    >
      <Visibility
        visible={statusContentIsVisible}
        onAnimationEnd={onAnimationEnd}
        animate
      >
        {statusContent}
      </Visibility>

      <HeightAnimation
        open={childrenAreVisible}
        onAnimationEnd={onAnimationEnd}
        animate
        keepInDOM
      >
        {children}
      </HeightAnimation>
    </div>
  )
}

InfoOverlay.setContent = setContent
withComponentMarkers(InfoOverlay, {
  _supportsSpacingProps: true,
})

export default InfoOverlay
