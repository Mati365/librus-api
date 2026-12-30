import type { AnyNode, DocumentSelection, LibrusDocument } from '../../types/index.js'
import type { Lesson, Timetable, TimetableLesson, Weekday } from './types.js'

const WEEKDAYS: readonly Weekday[] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
]

/** Reads the timetable page. */
export class TimetableParser {
  /**
   * @param $ Timetable page
   */
  constructor(private readonly $: LibrusDocument) {}

  /**
   * Parse the page.
   *
   * @returns Lessons by day
   */
  parse(): Timetable {
    const rows = this.findRows()
    const table: Timetable['table'] = {}

    for (const { hour, cells } of rows) {
      WEEKDAYS.slice(0, cells.length).forEach((weekday, index) => {
        const lessons = table[weekday] ??= []

        lessons.push(this.parseCell(cells[index]!, hour))
      })
    }

    return {
      hours: rows.map(({ hour }) => hour),
      table,
    }
  }

  /**
   * Find rows with lessons, skipping breaks and rows without an hour.
   *
   * @returns Hours with cells of consecutive days
   */
  private findRows(): TimetableRow[] {
    const rows = this.$('table.decorated.plan-lekcji tbody tr.line1')
    const lessonRows = rows.length > 0
      ? rows
      : this.$('tr.line1')

    return lessonRows
      .not('.line0')
      .toArray()
      .map(row => ({
        hour: this.$(row).find('th').text().trim(),
        // The first and the last cell contain the lesson number.
        cells: this.$(row).find('td').toArray().slice(1, -1),
      }))
      .filter(({ hour }) => hour)
  }

  /**
   * Parse lessons of a single day and hour.
   *
   * @param cell Table cell
   * @param time Hour of the lesson
   * @returns Current lesson, or `null` for a free hour
   */
  private parseCell(cell: AnyNode, time: string): TimetableLesson | null {
    const boxes = this.$(cell)
      .find('.text')
      .toArray()
      .map(box => this.$(box))
      .filter(box => box.trim())

    // Struck-through lessons are cancelled or moved.
    const groups = boxes.filter(box => !isStruckThrough(box)).map(box => parseLesson(box, time))
    const struckBox = boxes.find(isStruckThrough)

    const [active] = groups
    const struck = struckBox && parseLesson(struckBox, time)
    const lesson = active ?? struck

    if (!lesson) {
      return null
    }

    return {
      ...lesson,
      // Cancelled lessons are kept, so the consumer decides what to show.
      cancelled: !active,
      flag: this.parseFlag(cell),
      original: (active && struck) ?? null,
      ...(groups.length > 1 && { groups }),
    }
  }

  /**
   * Read info labels, e.g. "odwołane" or "zastępstwo".
   *
   * @param cell Table cell
   * @returns Labels joined with commas, or `null` without any
   */
  private parseFlag(cell: AnyNode): string | null {
    const labels = this.$(cell)
      .find('.plan-lekcji-info')
      .toArray()
      .map(label => this.$(label).trim())
      .filter(Boolean)

    // Lessons which swapped places have the same label twice.
    return [
      ...new Set(labels),
    ].join(', ') || null
  }
}

/**
 * Tell whether a lesson does not take place.
 *
 * @param box Box of the lesson
 * @returns Whether it is struck through
 */
function isStruckThrough(box: DocumentSelection): boolean {
  return box.closest('s').length > 0
}

/**
 * Parse a box of a lesson, e.g. `<b>Fizyka</b><br>- Kowal Jan s. 12`.
 *
 * @param box  Box of the lesson
 * @param time Hour of the lesson
 * @returns Lesson
 */
function parseLesson(box: DocumentSelection, time: string): Lesson {
  const [, detailsHtml = ''] = (box.html() ?? '').split(/<br\s*\/?>/)
  const details = cleanDetails(detailsHtml)
  const [, teacher, room] = details.match(/^(\s|.*?\S)\s+s\.\s+(\s|\S.*)$/) ?? []

  return {
    subject: box.find('b').text().trim(),
    teacher: (teacher ?? details).trim(),
    room: room?.trim() ?? '',
    time,
  }
}

/**
 * Remove tags, entities and the leading dash.
 *
 * @param html HTML with the teacher and the room
 * @returns Plain text
 */
function cleanDetails(html: string): string {
  const text = html
    .replace(/<[^>]*>/g, '')
    .trim()
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')

  return text.startsWith('-')
    ? text.slice(1).trim()
    : text
}

interface TimetableRow {
  hour: string
  cells: AnyNode[]
}
