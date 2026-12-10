export type Pose = {
  angle: number
  lift: number
  balance?: number
  pitch?: number
  x?: number
}

export type HomePlay = {
  space?: 'page'
  fixedAnchors?: boolean
  overflow?: boolean
  pose?: (
    time: number,
    index: number,
    length: number,
    width: number,
    height: number,
    room: { left: number; right: number }
  ) => Pose
  onPullReturn?: (rope: SVGPathElement) => void
  dispose?: () => void
}

const commands = {
  swing: () => import('./swing'),
  space: () => import('./space'),
  jump: () => import('./jump'),
  dance: () => import('./dance'),
  run: () => import('./run'),
  sleep: () => import('./sleep'),
  hide: () => import('./hide'),
  sail: () => import('./sail'),
  party: () => import('./party'),
  christmas: () => import('./christmas'),
  bergen: () => import('./bergen'),
  oslo: () => import('./oslo'),
}

export const homePlayCommands = Object.keys(commands)

export function isChristmasSeason(date = new Date()) {
  const month = date.getMonth()
  return month === 11 || (month === 0 && date.getDate() <= 6)
}

export function isHomePlay(value: string) {
  const command = value.trim().toLowerCase()
  return (
    Object.hasOwn(commands, command) &&
    (command !== 'oslo' ||
      Date.now() >= Date.parse('2026-11-12T00:00:00+01:00'))
  )
}

export function loadHomePlay(value: string) {
  const command = value.trim().toLowerCase()
  return isHomePlay(command)
    ? commands[command as keyof typeof commands]()
    : undefined
}
