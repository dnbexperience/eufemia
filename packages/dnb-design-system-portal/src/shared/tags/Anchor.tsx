/**
 * Anchor Tag
 *
 */

import type { AnchorHTMLAttributes, DetailedHTMLProps, Ref } from 'react'
import { Anchor as EufemiaAnchor } from '@dnb/eufemia/src'
import type { AnchorAllProps as Props } from '@dnb/eufemia/src/components/Anchor'
import { Link as RouterLink, type LinkProps } from 'react-router'
import { withTrailingSlash } from '../../../vite/client/with-trailing-slash'
import enGB from '@dnb/eufemia/src/shared/locales/en-GB'

export type AnchorProps = Props &
  DetailedHTMLProps<
    AnchorHTMLAttributes<HTMLAnchorElement>,
    HTMLAnchorElement
  >

function PortalLink({
  href,
  to = href,
  onClick = null,
  ref,
  ...props
}: AnchorProps) {
  return (
    <RouterLink
      to={withTrailingSlash(to)}
      ref={ref as Ref<HTMLAnchorElement>}
      {...(props as Omit<LinkProps, 'ref' | 'onClick' | 'to'>)}
      onClick={onClick}
    />
  )
}

export { PortalLink as Link }

export default function Anchor({ href, to = null, ...rest }: AnchorProps) {
  if (to) {
    href = to
  }

  if (href?.startsWith('!')) {
    href = href.substring(1)
  }

  const isAbsoluteUrl = href?.startsWith('http')
  const isHash = href?.startsWith('#')
  // mailto:, tel: and sms: are not routes. Leaving the scheme untouched keeps
  // them out of the router, which would otherwise resolve them as a path.
  const hasScheme = /^[a-z][a-z\d+\-.]*:/i.test(href)

  if (isAbsoluteUrl) {
    rest.target = '_blank'
    rest.rel = 'noreferrer'
  } else if (!hasScheme && !/^(\/|#)/.test(href)) {
    href = `/${href}`
  }

  // Static files, such as /fonts/dnb/LICENSE.txt, are not Portal routes.
  // The router would render its 404 page, so let the browser load them.
  const isFile = /\.[a-z\d]+$/i.test(href?.replace(/[?#].*$/, '') ?? '')

  const element = (
    isAbsoluteUrl || hasScheme || isHash || isFile ? 'a' : PortalLink
  ) as Props['element']

  // Portal pages are in English, while the component locale follows the demos
  return (
    <EufemiaAnchor
      href={href}
      element={element}
      targetBlankTitle={enGB['en-GB'].Anchor.targetBlankTitle}
      {...rest}
    />
  )
}
