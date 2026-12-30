import type { Element, LibrusDocument } from '../../types/index.js'
import type { GradeDetails } from './types.js'
import { mapTableValues } from '../../utils/tables.js'

const COMMON_KEYS = [
  'grade',
  'category',
  'date',
  'teacher',
  'lesson',
] as const
const AUTHOR_KEYS = ['user', 'comment'] as const

/**
 * Parse details of a grade.
 *
 * @param $     Page of the grade
 * @param table Table with details
 * @returns Details
 */
export function parseGradeDetails($: LibrusDocument, table: Element): GradeDetails {
  const optionalKeys = optionalKeysFor($(table).find('th').length)
  const details: Omit<GradeDetails, 'inAverage'> = mapTableValues($(table), [
    ...COMMON_KEYS,
    ...optionalKeys,
    ...AUTHOR_KEYS,
  ])

  if (optionalKeys.length === 0) {
    return details
  }

  const icon = $(table).find('img').attr('src')

  return { ...details, inAverage: icon === '/images/aktywne.png' }
}

/**
 * Tell which optional rows a table has.
 *
 * @param rows Number of rows
 * @returns Names of the rows
 */
function optionalKeysFor(rows: number): readonly OptionalKey[] {
  switch (rows) {
    // Grades such as "-"
    case 7: return []
    // Grades with multiplier 0
    case 8: return ['inAverage']
    default: return ['inAverage', 'multiplier']
  }
}

type OptionalKey = 'inAverage' | 'multiplier'
