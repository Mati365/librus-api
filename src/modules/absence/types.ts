export interface AbsenceDetails {
  type: string
  category?: string
  date: string
  subject: string
  lessonHour: string
  teacher: string
  trip: boolean
  addedBy: string
}

export interface AbsenceDay {
  date: string
  /** Absences by lesson, `null` for lessons without one */
  table: ({ type: string, id: number } | null)[]
  /** Text of the last five columns */
  info: string[]
}

/** Days by semester: the first one under `0`, the second one under `1`. Empty semesters are missing. */
export type Absences = Partial<Record<0 | 1, AbsenceDay[]>>
