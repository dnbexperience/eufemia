/**
 * Merges given props into a component's own props:
 * - A prop counts as an event handler when its name is `on` followed by an uppercase letter and the own value is a function.
 *   Both are then called: the given one first, then the own one, whose return value is the result.
 *   A given handler can return `false` to skip the own one. The `false` is returned, so components like Input can reject the change.
 *   No other return value of the given handler is passed on.
 *   A given value that is not a function keeps the own handler.
 *   A merged handler is a new function on every call, so it is not referentially stable.
 * - `className` values are joined.
 * - `style` objects are merged, where the given values win.
 * - For every other prop, the given value wins.
 */
export default function mergeProps<T extends Record<string, unknown>, U extends Record<string, unknown> = Record<string, unknown>>(props: T, givenProps?: U): T & U;
