import type { Librus } from '../../librus.js'
import type { Element, LibrusDocument } from '../../types/index.js'
import type { Receiver, ReceiversByType, ReceiverType } from './types.js'
import { page_url } from '../../config.js'
import { loadDocument } from '../../utils/document.js'
import { createForm } from '../../utils/form.js'

const COMPOSE_PATH = 'wiadomosci/2/5'
const SESSION_COOKIES = ['DZIENNIKSID', 'SDZIENNIKSID']
const SCHOOL_TYPES: readonly ReceiverType[] = [
  'wychowawca',
  'nauczyciel',
  'bibliotekarz',
  'sekretariat',
  'admin',
]

/** Loads people who can be written to, one request for each type. */
export class ReceiversLoader {
  /**
   * @param api              Librus client
   * @param groupId          Group ID
   * @param isVirtualClasses Whether to include virtual classes
   */
  constructor(
    private readonly api: Librus,
    private readonly groupId: number | string,
    private readonly isVirtualClasses: boolean,
  ) {}

  /**
   * Load all types.
   *
   * @returns Receivers by type, without parents when the class is unknown
   */
  async load(): Promise<ReceiversByType> {
    const page = await this.openComposePage()
    const classId = findClassId(page)
    const csrfToken = findCsrfToken(page)

    await this.checkSession()

    const requests = SCHOOL_TYPES.map(type => this.loadType(type, csrfToken))

    if (classId) {
      requests.push(this.loadType('rodzic', csrfToken, {
        klasa_rada_rodzicow: classId,
        klasa_opiekunowie: classId,
        klasa_rodzice: classId,
      }))
    }

    return Object.fromEntries(await Promise.all(requests)) as ReceiversByType
  }

  /**
   * Request the page for writing a message.
   *
   * @returns HTML of the page
   */
  private async openComposePage(): Promise<string> {
    const $ = await this.api._request('GET', COMPOSE_PATH)

    return $.html()
  }

  /** Make sure that there are cookies which Librus requires here. */
  private async checkSession(): Promise<void> {
    const cookies = await this.api.cookie.getCookies(page_url)
    const hasSession = SESSION_COOKIES.every(name => cookies.some(({ key }) => key === name))

    if (!hasSession) {
      throw new Error('Required cookies not found')
    }
  }

  /**
   * Load receivers of a single type.
   *
   * @param type        Type of receivers
   * @param csrfToken   Token from the page for writing a message
   * @param extraFields Additional form fields
   * @returns Type with its receivers
   */
  private async loadType(
    type: ReceiverType,
    csrfToken: string,
    extraFields: Record<string, string> = {},
  ): Promise<[ReceiverType, Receiver[]]> {
    const form = createForm({
      typAdresata: type,
      poprzednia: '5',
      tabZaznaczonych: '',
      czyWirtualneKlasy: this.isVirtualClasses.toString(),
      idGrupy: this.groupId.toString(),
      ...extraFields,
    })

    const response = await this.api.caller.post<string>(`${page_url}/getRecipients`, form, {
      headers: {
        'X-Requested-With': 'XMLHttpRequest',
        'Referer': `${page_url}/${COMPOSE_PATH}`,
        'requestkey': csrfToken,
      },
    })

    return [
      type,
      parseReceivers(loadDocument(response.data), type),
    ]
  }
}

/**
 * Find the class of the student: the last number of a line with a call like
 * `selectRecipients('rodzic', false, 0, <class ID>)`.
 *
 * @param html Page for writing a message
 * @returns Class ID, `undefined` when it is not known
 */
function findClassId(html: string): string | undefined {
  return html
    .split('\n')
    .filter(line => line.includes('false, 0'))
    .map(line => line.match(/\d+/g)?.at(-1) ?? '0')
    .map(digits => String(Number.parseInt(digits)))
    .find(id => id !== '0')
}

/**
 * Find the token which protects the list of receivers.
 *
 * @param html Page for writing a message
 * @returns Token
 */
function findCsrfToken(html: string): string {
  const [, token] = html.match(/var csrfTokenValue = "([^"]+)"/) ?? []

  if (!token) {
    throw new Error('CSRF token not found in page')
  }

  return token
}

/**
 * Parse a list of receivers, skipping incomplete rows.
 *
 * @param $    List of receivers
 * @param type Their type
 * @returns Receivers
 */
function parseReceivers($: LibrusDocument, type: ReceiverType): Receiver[] {
  const rows = $('table.message-recipients-detail tr[class*=\'line\']').toArray() as Element[]

  return rows
    .map(row => ({
      id: Number.parseInt($(row).find('input[name=\'DoKogo[]\']').val() as string),
      user: $(row).find('label').text().trim(),
      type,
    }))
    .filter(({ id, user }) => id && user)
}
