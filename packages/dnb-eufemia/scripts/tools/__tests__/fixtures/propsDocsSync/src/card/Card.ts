import type { HtmlAttributes } from '../shared/Html'

export type CardProps = { title?: string } & Omit<HtmlAttributes, 'rel'>

export type CardActionProps = Omit<CardProps, 'title'> & {
  target?: string
}

export function Card(props: CardProps | CardActionProps) {
  return props
}
