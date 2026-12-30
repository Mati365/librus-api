export interface Subject {
  id: number
  name: string
}

export interface HomeworkEntry {
  id: number
  subject: string
  user: string
  title: string
  type: string
  from: string
  to: string
  status: string
}

export interface HomeworkDetails {
  user: string
  title: string
  type: string
  from: string
  to: string
  content: string
}
