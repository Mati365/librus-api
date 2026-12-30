import type { AnyNode, Element, LibrusDocument } from '../../types/index.js'
import type { AbsenceDay, Absences } from './types.js'
import { RowCells } from '../../utils/row-cells.js'
import { extract } from '../../utils/text.js'

/** Reads the attendance page, where the second semester is above the first one. */
export class AbsencesParser {
  /**
   * @param $ Attendance page
   */
  constructor(private readonly $: LibrusDocument) {}

  /**
   * Parse the page.
   *
   * @returns Days by semester, without empty semesters
   */
  parse(): Absences {
    const rows = this.$('table.center.big.decorated tr[class*=\'line\']').toArray() as Element[]
    // Without the header, -1 leaves all rows in the first semester.
    const firstSemesterStart = rows.findIndex(row => this.readSemester(row) === 'Okres 1')

    const second = this.parseDays(rows.slice(0, Math.max(firstSemesterStart, 0)))
    const first = this.parseDays(rows.slice(Math.max(firstSemesterStart, 0)))

    return {
      ...(first.length > 0 && { 0: first }),
      ...(second.length > 0 && { 1: second }),
    }
  }

  /**
   * Read the header of a semester.
   *
   * @param row Table row
   * @returns Its text, empty for other rows
   */
  private readSemester(row: Element): string {
    return this.$(row).find('.center.bolded').text().trim()
  }

  /**
   * Parse rows, skipping headers and rows without a date.
   *
   * @param rows Table rows
   * @returns Days
   */
  private parseDays(rows: Element[]): AbsenceDay[] {
    return rows
      .filter(row => this.$(row).find('.center.bolded').length === 0)
      .map(row => new RowCells(this.$, row))
      .filter(cells => cells.text(0))
      .map(cells => ({
        date: cells.text(0),
        table: cells.at(1).children().toArray().map(lesson => this.parseLesson(lesson)),
        info: cells.lastTexts(5),
      }))
  }

  /**
   * Parse an absence at a single lesson.
   *
   * @param lesson Box with the type of the absence
   * @returns Absence, or `null` for an empty box
   */
  private parseLesson(lesson: AnyNode): AbsenceDay['table'][number] {
    const type = this.$(lesson).trim()

    if (!type) {
      return null
    }

    const onclick = this.$(lesson).find('a').attr('onclick')

    return {
      type,
      id: Number.parseInt(extract(onclick, /\/szczegoly\/(\d*)/)),
    }
  }
}
