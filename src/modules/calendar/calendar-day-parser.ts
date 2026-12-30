import type { AnyNode, Element, LibrusDocument } from '../../types/index.js'
import type { CalendarEntry } from './types.js'
import { extract, textWithLF } from '../../utils/text.js'
import { twoDigits } from './dates.js'

/** Reads a day of the calendar. */
export class CalendarDayParser {
  /**
   * @param $     Calendar page
   * @param day   Box of the day
   * @param month Month as YYYY-MM
   */
  constructor(
    private readonly $: LibrusDocument,
    private readonly day: Element,
    private readonly month: string,
  ) {}

  /**
   * Parse the day.
   *
   * @returns Entries, or `null` for a day without any
   */
  parse(): CalendarEntry[] | null {
    const dayNumber = this.$(this.day).find('.kalendarz-numer-dnia').text()
    const date = `${this.month}-${twoDigits(dayNumber)}`
    const cells = this.$(this.day).find('td').toArray()

    return cells.length > 0
      ? cells.map(cell => this.parseEntry(cell, date))
      : null
  }

  /**
   * Parse a single entry.
   *
   * @param cell Cell with the entry
   * @param day  Date as YYYY-MM-DD
   * @returns Entry
   */
  private parseEntry(cell: AnyNode, day: string): CalendarEntry {
    const onclick = this.$(cell).attr('onclick')
    const id = onclick
      ? Number.parseInt(extract(onclick, /\/(\d*)'$/))
      : 0

    return {
      id: id || -1,
      day,
      info: textWithLF(this.$(cell).attr('title')),
      title: textWithLF(cell),
    }
  }
}
