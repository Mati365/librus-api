import type { Element, LibrusDocument } from '../../types/index.js'
import type { AbsenceDetails } from './types.js'
import { mapTableValues } from '../../utils/tables.js'
import { makeBoolean } from '../../utils/text.js'

const KEYS = [
  'type',
  'category',
  'date',
  'subject',
  'lessonHour',
  'teacher',
  'trip',
  'addedBy',
] as const
const KEYS_WITHOUT_CATEGORY = [
  'type',
  'date',
  'subject',
  'lessonHour',
  'teacher',
  'trip',
  'addedBy',
] as const

/**
 * Parse details of an absence.
 *
 * @param $     Page of the absence
 * @param table Table with details
 * @returns Details
 */
export function parseAbsenceDetails($: LibrusDocument, table: Element): AbsenceDetails {
  const hasCategory = $(table).find('tr td:nth-child(2)').length >= KEYS.length
  const keys = hasCategory ? KEYS : KEYS_WITHOUT_CATEGORY
  const details: Omit<AbsenceDetails, 'trip'> & { trip: string } = mapTableValues($(table), keys)

  return {
    ...details,
    trip: makeBoolean(details.trip),
  }
}
