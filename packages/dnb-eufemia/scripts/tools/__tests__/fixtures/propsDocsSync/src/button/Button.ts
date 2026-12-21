export type ButtonProps = {
  text?: string
  label: string
  variant?: 'primary' | 'secondary'
  /** @deprecated Use `text` instead. */
  title?: string
  undocumented?: string
  /** @internal */
  internal?: boolean
  _private?: boolean
  className?: string
  blocked?: never
  onClick?: () => void
}
