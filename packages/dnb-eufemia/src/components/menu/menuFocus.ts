import { navigableMenuItemSelector } from '../../shared/helpers/menuKeyboardNavigation'

export function getNavigableMenuItems(container: HTMLElement) {
  return Array.from(
    container.querySelectorAll<HTMLElement>(navigableMenuItemSelector)
  ).filter(
    (item) => !item.closest('[hidden], [aria-hidden="true"], [inert]')
  )
}

export function focusMenuItem(item: HTMLElement) {
  item.focus({ preventScroll: true })

  const list = item.closest<HTMLElement>('[role="menu"]')
  if (!list || list.scrollHeight <= list.clientHeight) {
    return
  }

  const listTop = list.getBoundingClientRect().top + list.clientTop
  const { top, height } = item.getBoundingClientRect()
  const bottom = top + Math.min(height, list.clientHeight)
  const listBottom = listTop + list.clientHeight

  if (top < listTop) {
    list.scrollTop += top - listTop
  } else if (bottom > listBottom) {
    list.scrollTop += bottom - listBottom
  }
}
