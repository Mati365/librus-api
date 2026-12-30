export interface InboxEntry {
  id: number
  user: string
  title: string
  date: string
  read: boolean
  hasAttachments: boolean
}

export interface Attachment {
  name: string
  /** Pass it to `inbox.getFile` */
  path: string
}

export interface Message {
  title: string
  url: string
  id: number
  folderId: number
  date: string
  /** Sender, empty in the folder of sent messages */
  user: string
  content: string
  html: string | null
  read: boolean
  files: Attachment[]
}

export interface Announcement {
  title: string
  user: string
  date: string
  content: string
}

export type ReceiverType = 'wychowawca' | 'nauczyciel' | 'bibliotekarz' | 'sekretariat' | 'admin' | 'rodzic'

export interface Receiver {
  id: number
  user: string
  type: ReceiverType
}

/** `rodzic` is missing when the class of the student is unknown. */
export type ReceiversByType = Record<Exclude<ReceiverType, 'rodzic'>, Receiver[]> & { rodzic?: Receiver[] }
