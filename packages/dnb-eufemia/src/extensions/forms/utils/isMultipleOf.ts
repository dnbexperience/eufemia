// An integer multipleOf uses the exact remainder, so large integers are checked exactly.
// A decimal multipleOf allows for the rounding error of binary floats,
// e.g. 0.29 / 0.01 = 28.999999999999996
// That tolerance grows with the quotient, so once value / multipleOf is above about 1e15,
// a non-multiple can pass (e.g. 10000000000000.006 with 0.01). A double cannot hold
// that extra decimal digit reliably at this size anyway.
export function isMultipleOf(value: number, multipleOf: number) {
  if (Number.isInteger(multipleOf)) {
    return value % multipleOf === 0
  }

  const quotient = value / multipleOf
  return (
    Math.abs(quotient - Math.round(quotient)) <=
    Math.abs(quotient) * Number.EPSILON * 2
  )
}
