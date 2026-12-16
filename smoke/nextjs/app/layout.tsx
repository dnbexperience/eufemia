import type { ReactNode } from 'react'
import '@dnb/eufemia/style/dnb-ui-basis.min.css'
import '@dnb/eufemia/style/dnb-ui-core.min.css'
// Not dnb-ui-components.min.css: in v10 it references the flag SVGs outside the
// package (#8951), which webpack cannot resolve. The fix (#8952) is in v11.

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
