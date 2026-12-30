export interface Notifications {
  grades: number
  absence: number
  inbox: number
  announcements: number
  calendar: number
  homework: number
}

export interface AccountInfo {
  student: {
    nameSurname: string
    class: string
    index: string
    educator: string
  }
  account: {
    nameSurname: string
    login: string
  }
}

export interface GradeDetails {
  grade: string
  category: string
  date: string
  teacher: string
  lesson: string
  inAverage?: boolean
  multiplier?: string
  user: string
  comment: string
}

export interface Grade {
  id: number
  info: string
  value: string
}

export interface Semester {
  grades: Grade[]
  /** `NaN` when not available */
  tempAverage: number
  /** `NaN` when not available */
  average: number
}

export interface SubjectGrades {
  name: string
  semester: Semester[]
  /** `NaN` when not available */
  tempAverage: number
  /** `NaN` when not available */
  average: number
}
