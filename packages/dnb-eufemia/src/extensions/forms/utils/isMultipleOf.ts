// Allows for the rounding error of binary floats, e.g. 1.1 / 0.01 = 110.00000000000001
export function isMultipleOf(value: number, multipleOf: number) {
  const quotient = value / multipleOf
  return (
    Math.abs(quotient - Math.round(quotient)) <=
    Math.abs(quotient) * Number.EPSILON * 2
  )
}
