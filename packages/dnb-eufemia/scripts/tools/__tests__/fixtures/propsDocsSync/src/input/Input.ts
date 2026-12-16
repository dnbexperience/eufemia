export type InputProps = {
  value?: string
  skeleton?: boolean
}

export type InputSearchProps = Omit<InputProps, 'skeleton'> & {
  icon?: string
  skeleton?: string
}
