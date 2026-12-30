export interface CalendarEntry {
  /** `-1` when the entry has no details */
  id: number
  /** YYYY-MM-DD */
  day: string
  info: string | undefined
  title: string
}

export interface CalendarEvent {
  /** Same as `subject` */
  lesson?: string
  date?: string
  lessonNumber?: string
  teacher?: string
  type?: string
  subject?: string
  room?: string
  description?: string
  added?: string
  timespan?: string
}

export interface TeacherAbsence {
  teacher: string
  range: string
  added: string
}

export interface Lesson {
  subject: string
  teacher: string
  room: string
  time: string
}

export interface TimetableLesson extends Lesson {
  /** The lesson is struck through */
  cancelled: boolean
  /** Librus info label, e.g. "odwołane" or "zastępstwo" */
  flag: string | null
  /** Struck-through lesson replaced by this one */
  original: Lesson | null
  /** All lessons held at the same time, present when the class is split into groups */
  groups?: Lesson[]
}

export type Weekday = 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday'

export interface Timetable {
  hours: string[]
  /** Lessons by day, in the order of `hours`; `null` stands for a free hour */
  table: Partial<Record<Weekday, (TimetableLesson | null)[]>>
}
