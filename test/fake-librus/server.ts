import type { IncomingMessage, Server, ServerResponse } from 'node:http'
import type { AddressInfo } from 'node:net'
import type { Message } from './pages.ts'
import { Buffer } from 'node:buffer'
import http from 'node:http'
import { parseFields } from './network.ts'
import * as pages from './pages.ts'

const SYNERGIA = 'synergia.librus.pl'
const API = 'api.librus.pl'
const SANDBOX = 'sandbox.librus.pl'

/** The only account known to the fake server. */
export const credentials = { login: '1234567r', pass: 'zażółć&=+ %' }

function redirect(location: string, cookies: string[] = []): FakeReply {
  return {
    status: 302,
    headers: {
      location,
      ...(cookies.length > 0 && { 'set-cookie': cookies }),
    },
  }
}

function json(value: unknown, status = 200): FakeReply {
  return {
    status,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(value),
  }
}

function cookiesOf(request: RecordedRequest): Record<string, string> {
  const pairs = (request.headers.cookie ?? '').split('; ').filter(Boolean)

  return Object.fromEntries(pairs.map((pair) => {
    const separator = pair.indexOf('=')

    return [
      pair.slice(0, separator),
      pair.slice(separator + 1),
    ]
  }))
}

/**
 * Stateful stand-in for the Librus hosts used by the library: Synergia, the
 * OAuth API and the attachment sandbox, told apart by the Host header.
 */
export class FakeLibrus {
  readonly requests: RecordedRequest[] = []
  readonly messages: Message[] = structuredClone(pages.initialMessages)
  readonly sent: { recipients: string[], title: string, content: string }[] = []

  /** How many key checks report an attachment as not ready yet. */
  pendingFileChecks = 0

  private readonly overrides = new Map<string, Handler>()
  private readonly server: Server
  private readonly open: boolean
  private readonly oauthStates = new Set<string>()
  private readonly apiSessions = new Map<string, { authenticated: boolean }>()
  private readonly codes = new Set<string>()
  private readonly sessions = new Set<string>()
  private readonly csrfToken = 'csrf-token-123'
  private counter = 0

  constructor({ open = false }: FakeLibrusOptions = {}) {
    this.open = open
    this.server = http.createServer((request, response) => {
      this.handle(request, response).catch((error: unknown) => {
        response.writeHead(500).end(String(error))
      })
    })
  }

  get port(): number {
    return (this.server.address() as AddressInfo).port
  }

  /** Number of times a login form has been submitted. */
  get loginAttempts(): number {
    return this.requests.filter(({ host, method }) => host === API && method === 'POST').length
  }

  async start(port = 0): Promise<this> {
    await new Promise<void>((resolve, reject) => {
      this.server.once('error', reject)
      this.server.listen(port, '127.0.0.1', resolve)
    })

    return this
  }

  async stop(): Promise<void> {
    const closed = new Promise<void>(resolve => this.server.close(() => resolve()))

    this.server.closeAllConnections()
    await closed
  }

  /**
   * Replace the reply for a route.
   *
   * @param route "METHOD host/path"; the host defaults to Synergia, the query is ignored
   */
  respond(route: `${'GET' | 'POST'} ${string}`, reply: Reply | Handler): void {
    const [method, target = ''] = route.split(' ')
    const key = target.startsWith('/')
      ? `${method} ${SYNERGIA}${target}`
      : route

    this.overrides.set(key, typeof reply === 'function'
      ? reply
      : () => reply)
  }

  /** Forget all signed-in sessions, as if they had expired. */
  expireSessions(): void {
    this.sessions.clear()
  }

  private async handle(incoming: IncomingMessage, response: ServerResponse): Promise<void> {
    const chunks: Buffer[] = []

    for await (const chunk of incoming) {
      chunks.push(chunk as Buffer)
    }

    const host = this.open
      ? SYNERGIA
      : (incoming.headers.host ?? '').replace(/:\d+$/, '')
    const path = incoming.url ?? '/'
    const url = new URL(path, `https://${host}`)
    const request: RecordedRequest = {
      method: incoming.method ?? 'GET',
      host,
      path,
      headers: incoming.headers,
      fields: await parseFields(Buffer.concat(chunks), incoming.headers['content-type'] ?? ''),
    }

    this.requests.push(request)

    const override = this.overrides.get(`${request.method} ${host}${url.pathname}`)
    const reply = override
      ? override(request, url)
      : this.route(request, url)
    const { status = 200, headers = {}, body = '', hang = false } = typeof reply === 'string'
      ? { body: reply }
      : reply

    if (hang) {
      return
    }

    response.writeHead(status, { 'content-type': 'text/html; charset=utf-8', ...headers }).end(body)
  }

  private route(request: RecordedRequest, url: URL): Reply {
    switch (url.hostname) {
      case SYNERGIA: return this.synergia(request, url)
      case API: return this.api(request, url)
      case SANDBOX: return this.sandbox(request, url)
      default: return { status: 502, body: `Unknown host ${url.hostname}` }
    }
  }

  private nextId(prefix: string): string {
    this.counter += 1

    return `${prefix}-${this.counter}`
  }

  private api(request: RecordedRequest, url: URL): Reply {
    const session = this.apiSessions.get(cookiesOf(request).DZIENNIKSID ?? '')
    const base = '/OAuth/Authorization'

    if (url.pathname === base && request.method === 'GET') {
      const state = url.searchParams.get('state')

      if (state === null) {
        return session
          ? pages.loginPage
          : { status: 400, body: 'invalid_request' }
      }

      if (!this.oauthStates.has(state)) {
        return { status: 400, body: 'invalid_state' }
      }

      const id = this.nextId('api')

      this.apiSessions.set(id, { authenticated: false })

      return redirect(`${base}?client_id=46`, [`DZIENNIKSID=${id}; Path=/; Secure; HttpOnly`])
    }

    if (!session) {
      return json({
        status: 'error',
        errors: [
          { code: 'no_session' },
        ],
      }, 403)
    }

    if (url.pathname === base) {
      const fields = Object.fromEntries(request.fields)
      const looksLikeBrowser = request.headers['x-requested-with'] === 'XMLHttpRequest'
        && request.headers.origin === `https://${API}`
        && /^.[^\n\r_\u2028\u2029]*_.+$/.test(String(request.headers['x-baner']))

      if (!looksLikeBrowser || fields.action !== 'login' || fields.login !== credentials.login || fields.pass !== credentials.pass) {
        return json({
          status: 'error',
          errors: [
            { code: 1, message: 'Nieprawidłowy login i/lub hasło.' },
          ],
        }, 403)
      }

      session.authenticated = true

      return json({ status: 'ok', goTo: `${base}/2FA?client_id=46` })
    }

    if (!session.authenticated) {
      return { status: 403, body: 'login_required' }
    }

    if (url.pathname === `${base}/2FA`) {
      return redirect(`${base}/PerformLogin?client_id=46`)
    }

    if (url.pathname === `${base}/PerformLogin`) {
      return redirect('Grant?client_id=46')
    }

    if (url.pathname === `${base}/Grant`) {
      const code = this.nextId('code')

      this.codes.add(code)

      return redirect(`https://${SYNERGIA}/loguj/portalRodzina?code=${code}`)
    }

    return { status: 404 }
  }

  private synergia(request: RecordedRequest, url: URL): Reply {
    if (url.pathname === '/loguj/portalRodzina') {
      const code = url.searchParams.get('code')

      if (code === null) {
        const state = this.nextId('state')

        this.oauthStates.add(state)

        return redirect(
          `https://${API}/OAuth/Authorization?client_id=46&response_type=code&scope=mydata&state=${state}`,
          [`oauth_state=${state}; Path=/; Secure; HttpOnly`],
        )
      }

      if (!this.codes.delete(code)) {
        return { status: 400, body: 'invalid_code' }
      }

      const id = this.nextId('synergia')

      this.sessions.add(id)

      return {
        headers: {
          'set-cookie': [`DZIENNIKSID=${id}; Path=/; Secure; HttpOnly`, `SDZIENNIKSID=s${id}; Path=/; Secure`],
        },
        body: pages.startPage,
      }
    }

    if (!this.open && !this.sessions.has(cookiesOf(request).DZIENNIKSID ?? '')) {
      return pages.noAccessPage
    }

    return this.page(request, url.pathname) ?? { status: 404, body: 'Nie znaleziono' }
  }

  private page({ method, fields, headers }: RecordedRequest, path: string): Reply | undefined {
    const route = `${method} ${path}`
    const staticPages: Record<string, string> = {
      'GET /': pages.startPage,
      'GET /uczen_index': pages.startPage,
      'GET /informacja': pages.accountPage,
      'GET /przegladaj_oceny/uczen': pages.gradesPage,
      'GET /przegladaj_nb/uczen': pages.absencesPage,
      'GET /ogloszenia': pages.announcementsPage,
      'GET /moje_zadania': pages.homeworkPage,
      'POST /moje_zadania': pages.homeworkPage,
      'GET /terminarz': pages.calendarPage,
      'POST /terminarz': pages.calendarPage,
      'GET /przegladaj_plan_lekcji': pages.timetablePage,
      'POST /przegladaj_plan_lekcji': pages.timetablePage,
      'GET /przegladaj_oceny/szczegoly/101': pages.detailsTable(pages.gradeRows.full),
      'GET /przegladaj_oceny/szczegoly/102': pages.detailsTable(pages.gradeRows.inactive),
      'GET /przegladaj_oceny/szczegoly/103': pages.detailsTable(pages.gradeRows.noMultiplier),
      'GET /przegladaj_oceny/szczegoly/104': pages.detailsTable(pages.gradeRows.minimal),
      'GET /przegladaj_oceny_punktowe/szczegoly/201': pages.detailsTable(pages.gradeRows.full),
      'GET /przegladaj_oceny_punktowe/szczegoly/203': pages.detailsTable(pages.gradeRows.noMultiplier),
      'GET /przegladaj_oceny_punktowe/szczegoly/204': pages.detailsTable(pages.gradeRows.minimal),
      'GET /przegladaj_nb/szczegoly/501': pages.detailsTable(pages.absenceRows.withCategory),
      'GET /przegladaj_nb/szczegoly/502': pages.detailsTable(pages.absenceRows.withoutCategory),
      'GET /terminarz/szczegoly/7001': pages.detailsTable(pages.eventRows),
      'GET /terminarz/szczegoly/7003': pages.detailsTable(pages.eventWithoutSubjectRows),
      'GET /terminarz/szczegoly_wolne/7002': pages.detailsTable(pages.teacherAbsenceRows, 'decorated small center'),
      'GET /moje_zadania/podglad/8001': pages.detailsTable(pages.homeworkRows),
      'GET /wiadomosci/2/5': pages.composePage(this.csrfToken, 4321),
    }

    if (route in staticPages) {
      return staticPages[route]
    }

    // Details of something that does not exist: a regular page without the table.
    if (/^GET \/(?:przegladaj_\w+|terminarz|moje_zadania)\/(?:szczegoly\w*|podglad)\/\d+$/.test(route)) {
      return pages.layout('<p>Brak danych</p>')
    }

    if (route === 'POST /getRecipients') {
      if (headers.requestkey !== this.csrfToken || headers['x-requested-with'] !== 'XMLHttpRequest') {
        return { status: 403, body: 'csrf' }
      }

      return pages.recipientsFragment(Object.fromEntries(fields).typAdresata ?? '')
    }

    if (route === 'POST /wiadomosci/5') {
      return this.receiveMessage(fields)
    }

    if (route === 'POST /wiadomosci') {
      return this.removeMessage(fields)
    }

    const attachment = /^GET \/wiadomosci\/pobierz_zalacznik\/\d+\/(\d+)$/.exec(route)

    if (attachment) {
      return redirect(attachment[1] === '1'
        ? `https://${SANDBOX}/GetFile/file-1`
        : `https://${SANDBOX}/index.php?action=CSTryToDownload&singleUseKey=key-2`)
    }

    const message = /^GET \/wiadomosci\/1\/(\d+)\/(\d+)(?:\/f0)?$/.exec(route)

    if (message) {
      const found = this.messages.find(({ id, folder }) => id === Number(message[2]) && folder === Number(message[1]))

      return found
        ? pages.messagePage(found)
        : pages.layout('<p>Brak wiadomości</p>')
    }

    const folder = /^GET \/wiadomosci(?:\/(\d+))?$/.exec(route)

    if (folder) {
      return pages.inboxPage(Number(folder[1] ?? 5), this.messages)
    }

    return undefined
  }

  private receiveMessage(fields: [string, string][]): string {
    const values = Object.fromEntries(fields)
    const recipients = fields.filter(([name]) => name.startsWith('DoKogo')).map(([, value]) => value)
    const known = Object.values(pages.recipients).flat().map(([id]) => String(id))

    if (values.wyslij !== 'Wyślij' || !recipients.every(id => known.includes(id))) {
      return pages.layout('<div class="red container">Nie wysłano wiadomości</div>')
    }

    this.sent.push({ recipients, title: values.temat ?? '', content: values.tresc ?? '' })

    return pages.confirmationPage('Wiadomość została wysłana')
  }

  private removeMessage(fields: [string, string][]): string {
    const values = Object.fromEntries(fields)
    const index = this.messages.findIndex(({ id }) => id === Number(values.Wid))

    if (values.tak !== 'Tak' || index === -1) {
      return pages.layout('<div class="red container">Nie usunięto</div>')
    }

    this.messages.splice(index, 1)

    return pages.confirmationPage('Wiadomość została usunięta')
  }

  private sandbox({ method, fields }: RecordedRequest, url: URL): Reply {
    const file = (name: string): FakeReply => ({
      headers: { 'content-type': 'application/octet-stream' },
      body: fileContents(name),
    })

    if (url.pathname === '/GetFile/file-1/get') {
      return file('file-1')
    }

    const action = url.searchParams.get('action')

    if (method === 'POST' && action === 'CSCheckKey' && Object.fromEntries(fields).singleUseKey === 'key-2') {
      if (this.pendingFileChecks > 0) {
        this.pendingFileChecks -= 1

        return json({ status: 'pending' })
      }

      return json({ status: 'ready' })
    }

    if (action === 'CSDownload' && url.searchParams.get('singleUseKey') === 'key-2') {
      return file('key-2')
    }

    return { status: 404 }
  }
}

/** Binary body (including bytes that are not valid UTF-8) of a served attachment. */
export function fileContents(name: string): Buffer {
  return Buffer.concat([
    Buffer.from(`${name}\n`),
    Buffer.from(Array.from({ length: 256 }, (_, byte) => byte)),
  ])
}

export interface RecordedRequest {
  method: string
  host: string
  path: string
  headers: http.IncomingHttpHeaders
  fields: [string, string][]
}

export interface FakeReply {
  status?: number
  headers?: http.OutgoingHttpHeaders
  body?: string | Buffer
  /** Accept the request, but never answer. */
  hang?: boolean
}

type Reply = FakeReply | string

type Handler = (request: RecordedRequest, url: URL) => Reply

export interface FakeLibrusOptions {
  /** Serve pages without signing in and treat every host as Synergia. Handy in a browser. */
  open?: boolean
}
