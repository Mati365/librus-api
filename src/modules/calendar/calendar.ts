import type { OrMissing } from '../../types/index.js'
import type { CalendarEntry, CalendarEvent, TeacherAbsence, Timetable } from './types.js'
import { createForm } from '../../utils/form.js'
import { Resource } from '../resource.js'
import { CalendarDayParser } from './calendar-day-parser.js'
import { currentWeek, formatMonth, startOfMonth } from './dates.js'
import { TimetableParser } from './timetable-parser.js'

const TEACHER_ABSENCE_KEYS = ['teacher', 'range', 'added'] as const

const EVENT_KEYS = {
  'Data': 'date',
  'Nr lekcji': 'lessonNumber',
  'Nauczyciel': 'teacher',
  'Rodzaj': 'type',
  'Przedmiot': 'subject',
  'Sala': 'room',
  'Opis': 'description',
  'Data dodania': 'added',
  'Przedział czasu': 'timespan',
} as const

/** Calendar of events and the timetable */
export class Calendar extends Resource {
  /**
   * Get details of an event.
   *
   * @see https://synergia.librus.pl/terminarz/szczegoly
   * @param id        Event ID
   * @param isAbsence Pass `true` when the event is an absence of a teacher
   * @returns Details, or 0 when there is no such event
   */
  getEvent(id: number | string, isAbsence?: false): Promise<OrMissing<CalendarEvent>>
  getEvent(id: number | string, isAbsence: true): Promise<OrMissing<TeacherAbsence>>
  getEvent(id: number | string, isAbsence?: boolean): Promise<OrMissing<CalendarEvent | TeacherAbsence>>
  async getEvent(id: number | string, isAbsence = false): Promise<OrMissing<CalendarEvent | TeacherAbsence>> {
    if (isAbsence) {
      return this.api._tableMapper(
        `terminarz/szczegoly_wolne/${id}`,
        'table.decorated.small.center tbody',
        TEACHER_ABSENCE_KEYS,
      )
    }

    const event = await this.api._tableMapper(
      `terminarz/szczegoly/${id}`,
      'table.decorated.medium.center tbody',
      EVENT_KEYS,
    )

    return event && { lesson: event.subject, ...event }
  }

  /**
   * Get events of a month.
   *
   * @see https://synergia.librus.pl/terminarz
   * @param month Month (1-12), by default the current one
   * @param year  Year, by default the current one
   * @returns Entries grouped by day, without empty days
   */
  getCalendar(month?: number, year?: number): Promise<CalendarEntry[][]> {
    const date = startOfMonth(month, year)

    return this.api._mapper(
      'terminarz',
      'table.kalendarz.decorated.center tbody td .kalendarz-dzien',
      ($, day) => new CalendarDayParser($, day, formatMonth(date)).parse(),
      'post',
      createForm({
        miesiac: date.getMonth() + 1,
        rok: date.getFullYear(),
      }),
    )
  }

  /**
   * Get the timetable of a week, the current one unless both dates are given.
   *
   * @see https://synergia.librus.pl/przegladaj_plan_lekcji
   * @param from Monday, e.g. 2015-12-14
   * @param to   Sunday, e.g. 2015-12-20
   * @returns Lessons by day
   */
  async getTimetable(from?: string, to?: string): Promise<Timetable> {
    const week = from && to
      ? `${from}_${to}`
      : currentWeek()
    const $ = await this.api._request('post', 'przegladaj_plan_lekcji', createForm({ tydzien: week }))

    return new TimetableParser($).parse()
  }
}
