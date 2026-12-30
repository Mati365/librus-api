/**
 * Format a date the way Librus does.
 *
 * @param date Date
 * @returns YYYY-MM-DD in local time
 */
export function formatDate(date: Date): string {
  return `${formatMonth(date)}-${twoDigits(date.getDate())}`
}

/**
 * Format the month of a date.
 *
 * @param date Date
 * @returns YYYY-MM in local time
 */
export function formatMonth(date: Date): string {
  return `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}`
}

/**
 * Pad a number to two digits.
 *
 * @param value Number
 * @returns Text of at least two characters
 */
export function twoDigits(value: number | string): string {
  return String(value).padStart(2, '0')
}

/**
 * Find the first day of a month.
 *
 * @param month Month counted from 1, by default the current one
 * @param year  Year, by default the current one
 * @returns Date, safe from overflowing into the next month
 */
export function startOfMonth(month?: number, year?: number): Date {
  const date = new Date()

  date.setDate(1)

  if (month) {
    date.setMonth(month - 1)
  }

  if (year) {
    date.setFullYear(year)
  }

  return date
}

/**
 * Find the current week.
 *
 * @returns Monday and Sunday joined with "_"
 */
export function currentWeek(): string {
  const monday = new Date()
  const daysSinceMonday = (monday.getDay() + 6) % 7

  monday.setDate(monday.getDate() - daysSinceMonday)

  const sunday = new Date(monday)

  sunday.setDate(monday.getDate() + 6)

  return `${formatDate(monday)}_${formatDate(sunday)}`
}
