// Allows for the rounding error of binary floats, e.g. 0.29 / 0.01 = 28.999999999999996
export function isMultipleOf(value: number, multipleOf: number) {
  const quotient = value / multipleOf
  return (
    Math.abs(quotient - Math.round(quotient)) <=
    Math.abs(quotient) * Number.EPSILON * 2
  )
}
