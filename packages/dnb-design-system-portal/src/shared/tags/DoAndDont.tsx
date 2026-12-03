import type { ReactNode } from 'react'
import { clsx } from 'clsx'
import {
  doAndDontStyle,
  doAndDontItemStyle,
  dontItemStyle,
} from './DoAndDont.module.scss'

/**
 * Lays out the "Do" and "Don't" lists of a "Do and don't" section side by
 * side. The portal-mdx plugin adds it, so the page source stays Markdown.
 */
export function DoAndDont({ children }: { children?: ReactNode }) {
  return <div className={doAndDontStyle}>{children}</div>
}

export function DoAndDontItem({
  variant,
  children,
}: {
  variant: 'do' | 'dont'
  children?: ReactNode
}) {
  return (
    <div
      className={clsx(
        doAndDontItemStyle,
        variant === 'dont' && dontItemStyle
      )}
    >
      {children}
    </div>
  )
}
