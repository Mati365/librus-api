/**
 * Read a numeric option, tolerating anything passed from JavaScript.
 *
 * @param value          Passed value
 * @param rules          Accepted range
 * @param rules.fallback Result for values which are not positive numbers
 * @param rules.max      Upper limit
 * @param rules.zero     Whether 0 is accepted too
 * @returns Valid number
 */
export function numberOption(value: unknown, { fallback, max, zero = false }: NumberRules): number {
  const number = Number(value)
  const isInRange = number > 0 || (zero && number === 0)

  return Number.isFinite(number) && isInRange
    ? Math.min(number, max)
    : fallback
}

export interface NumberRules {
  fallback: number
  max: number
  zero?: boolean
}
