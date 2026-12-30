import type { Element, LibrusDocument } from '../../types/index.js'
import type { Announcement } from './types.js'
import { textWithLF } from '../../utils/text.js'

/**
 * Parse an announcement.
 *
 * @param $     Page of announcements
 * @param table Table with a single announcement
 * @returns Announcement
 */
export function parseAnnouncement($: LibrusDocument, table: Element): Announcement {
  const [, user, date, content] = $(table).find('td').toArray().map(cell => textWithLF(cell))

  return {
    title: $(table).find('thead').text().trim(),
    user: user ?? '',
    date: date ?? '',
    content: content ?? '',
  }
}
