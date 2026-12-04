/**
 * Returns the selected values that no option matches, each once.
 * Values are compared as strings, so the number 1 matches the option value "1".
 */
export default function getUnmatchedValues<Value extends string | number>(
  values: Array<Value>,
  optionValues: Array<string | number>
): Array<Value> {
  const optionKeys = new Set(optionValues.map(String))
  const unmatched = new Map<string, Value>()

  for (const value of values) {
    const key = String(value)
    if (!optionKeys.has(key) && !unmatched.has(key)) {
      unmatched.set(key, value)
    }
  }

  return Array.from(unmatched.values())
}
