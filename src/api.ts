import type { AxiosInstance } from 'axios'
import type { Readable } from 'node:stream'
import type { Cookie } from 'tough-cookie'
import type * as absence from './modules/absence/index.js'
import type * as calendar from './modules/calendar/index.js'
import type * as homework from './modules/homework/index.js'
import type * as inbox from './modules/inbox/index.js'
import type * as info from './modules/info/index.js'
import type { LibrusDocument, Parser, Truthy } from './types/index.js'
import type * as types from './types/index.js'
import { CookieJar } from 'tough-cookie'
import { Session } from './auth/session.js'
import { page_url } from './config.js'
import { createHttpClient } from './http/client.js'
import { Absence } from './modules/absence/index.js'
import { Calendar } from './modules/calendar/index.js'
import { Homework } from './modules/homework/index.js'
import { AttachmentDownloader } from './modules/inbox/attachment-downloader.js'
import { Inbox } from './modules/inbox/index.js'
import { Info } from './modules/info/index.js'
import { arrayMapper, loadDocument } from './utils/document.js'
import { mapTableValues, tableValues } from './utils/tables.js'
import { safeLibrusUrl } from './utils/urls.js'

const DEFAULT_OPTIONS = {
  requestTimeout: 30_000,
  filePollAttempts: 10,
  filePollDelay: 500,
}

/**
 * Librus API client
 *
 * @example
 * const client = Librus.withCredentials('login', 'pass')
 * const grades = await client.info.getGrades()
 */
class Librus {
  /** Cookies of the session */
  readonly cookie = new CookieJar()
  /** Request and attachment polling options */
  readonly options: Omit<types.LibrusOptions, 'credentials'>
  /** HTTP client with cookies of the session */
  caller: AxiosInstance

  readonly inbox: Inbox
  readonly homework: Homework
  readonly absence: Absence
  readonly calendar: Calendar
  readonly info: Info

  readonly #session: Session

  /**
   * @param _cookies Ignored, kept for compatibility
   * @param options  Request, attachment polling and sign-in options
   */
  constructor(_cookies?: unknown, options?: types.LibrusOptions | null) {
    const { credentials, ...rest } = options ?? {}

    this.options = {
      ...DEFAULT_OPTIONS,
      ...rest,
    }
    this.cookie.setCookieSync('TestCookie=1;', page_url)
    this.caller = createHttpClient(this.cookie, this.options.requestTimeout)
    this.#session = new Session(this, credentials)

    this.inbox = new Inbox(this)
    this.homework = new Homework(this)
    this.absence = new Absence(this)
    this.calendar = new Calendar(this)
    this.info = new Info(this)
  }

  /**
   * Create a client which signs in by itself on the first call.
   *
   * @param login   Librus login
   * @param pass    Librus password
   * @param options Request and attachment polling options
   * @returns Client
   */
  static withCredentials(login: string, pass: string, options: types.LibrusOptions = {}): Librus {
    return new this(undefined, {
      ...options,
      credentials: { login, pass },
    })
  }

  /**
   * Sign in to Librus. Calls made in the meantime wait for it to finish.
   *
   * With credentials passed to the constructor it is optional and needs no
   * arguments, but calling it early makes the first call faster. Credentials
   * passed here replace those from the constructor, which are then forgotten.
   *
   * @param login Librus login
   * @param pass  Librus password
   * @returns Cookies of the session
   */
  authorize(login?: string, pass?: string): Promise<Cookie[]> {
    const hasArguments = login !== undefined || pass !== undefined

    return hasArguments
      ? this.#session.authorizeAs({ login, pass } as types.Credentials)
      : this.#session.authorize()
  }

  /**
   * Get the HTTP client once the session is ready.
   *
   * @internal
   * @returns HTTP client
   */
  async _authorizedCaller(): Promise<AxiosInstance> {
    await this.#session.ready()

    return this.caller
  }

  /**
   * Make a request and parse the returned page.
   *
   * @param method      HTTP method
   * @param apiFunction Path in Synergia or a full https:// URL
   * @param data        Form data
   * @returns Parsed page
   */
  async _request(method: string, apiFunction: string, data?: unknown): Promise<LibrusDocument> {
    const url = apiFunction.startsWith('https://')
      ? apiFunction
      : `${page_url}/${apiFunction}`
    const caller = await this._authorizedCaller()
    const response = await caller.request<string>({ method, url, data })

    return loadDocument(response.data)
  }

  /**
   * Download a message attachment.
   *
   * @param path Path from the message page (wiadomosci/pobierz_zalacznik/<message id>/<file id>)
   * @returns Stream with the content
   */
  _getFile(path: string): Promise<Readable> {
    // Not a part of the promise: invalid paths have always thrown synchronously.
    const url = safeLibrusUrl(path, `${page_url}/`)

    return this._authorizedCaller()
      .then(caller => new AttachmentDownloader(caller, this.options).download(url))
  }

  /**
   * Request a page and map its elements, dropping falsy results.
   *
   * @param apiFunction Path in Synergia
   * @param cssPath     CSS path to the elements
   * @param parser      Called for every element
   * @param method      HTTP method
   * @param data        Form data
   * @returns Truthy results of the parser
   */
  async _mapper<T>(
    apiFunction: string,
    cssPath: string,
    parser: Parser<T>,
    method = 'get',
    data?: unknown,
  ): Promise<Truthy<T>[]> {
    const $ = await this._request(method, apiFunction, data)

    return arrayMapper($, parser, cssPath)
  }

  /**
   * Request a page and map its elements like `_mapper`, but take only the first result.
   *
   * @param apiFunction Path in Synergia
   * @param cssPath     CSS path to the element
   * @param parser      Called for every element
   * @param method      HTTP method
   * @param data        Form data
   * @returns First truthy result of the parser, or 0 without any
   */
  async _singleMapper<T>(
    apiFunction: string,
    cssPath: string,
    parser: Parser<T>,
    method?: string,
    data?: unknown,
  ): Promise<types.OrMissing<Truthy<T>>> {
    const [first = 0] = await this._mapper(apiFunction, cssPath, parser, method, data)

    return first
  }

  /**
   * Request a page and parse its two column table.
   *
   * @param apiFunction Path in Synergia
   * @param cssPath     CSS path to the table
   * @param keys        Names of consecutive rows, or names by row headers
   * @returns Values by name, or 0 without the table
   */
  _tableMapper<K extends string>(
    apiFunction: string,
    cssPath: string,
    keys: readonly K[],
  ): Promise<types.OrMissing<Record<K, string>>>
  _tableMapper<K extends string>(
    apiFunction: string,
    cssPath: string,
    keys: Readonly<Record<string, K>>,
  ): Promise<types.OrMissing<Partial<Record<K, string>>>>
  _tableMapper(
    apiFunction: string,
    cssPath: string,
    keys: readonly string[] | Readonly<Record<string, string>>,
  ): Promise<types.OrMissing<Partial<Record<string, string>>>> {
    return this._singleMapper(apiFunction, cssPath, ($, table) =>
      isKeyList(keys)
        ? mapTableValues($(table), keys)
        : tableValues($(table), keys))
  }

  static readonly _loadDocument = loadDocument
  static readonly arrayMapper = arrayMapper
  static readonly mapTableValues = mapTableValues
  static readonly tableValues = tableValues
}

/**
 * Tell apart both kinds of table keys.
 *
 * @param keys Names of consecutive rows, or names by row headers
 * @returns Whether the names are given in the order of rows
 */
function isKeyList(keys: readonly string[] | Readonly<Record<string, string>>): keys is readonly string[] {
  return Array.isArray(keys)
}

/** Types available as e.g. `Librus.Message` */
// eslint-disable-next-line ts/no-namespace -- the only way to add types to `export =`
declare namespace Librus {
  export type AbsenceDay = absence.AbsenceDay
  export type AbsenceDetails = absence.AbsenceDetails
  export type Absences = absence.Absences
  export type AccountInfo = info.AccountInfo
  export type Announcement = inbox.Announcement
  export type Attachment = inbox.Attachment
  export type CalendarEntry = calendar.CalendarEntry
  export type CalendarEvent = calendar.CalendarEvent
  export type Credentials = types.Credentials
  export type Grade = info.Grade
  export type GradeDetails = info.GradeDetails
  export type HomeworkDetails = homework.HomeworkDetails
  export type HomeworkEntry = homework.HomeworkEntry
  export type InboxEntry = inbox.InboxEntry
  export type Lesson = calendar.Lesson
  export type LibrusOptions = types.LibrusOptions
  export type Message = inbox.Message
  export type Notifications = info.Notifications
  export type Receiver = inbox.Receiver
  export type ReceiversByType = inbox.ReceiversByType
  export type ReceiverType = inbox.ReceiverType
  export type Semester = info.Semester
  export type Subject = homework.Subject
  export type SubjectGrades = info.SubjectGrades
  export type TeacherAbsence = calendar.TeacherAbsence
  export type Timetable = calendar.Timetable
  export type TimetableLesson = calendar.TimetableLesson
  export type Weekday = calendar.Weekday
}

export = Librus
