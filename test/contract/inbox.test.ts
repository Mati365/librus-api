import type { Readable } from 'node:stream'
import { buffer } from 'node:stream/consumers'
import { expect, it } from 'vitest'
import { composePage, layout } from '../fake-librus/pages.ts'
import { fileContents } from '../fake-librus/server.ts'
import { describeContract } from '../setup.ts'

const FIRST_FILE = 'wiadomosci/pobierz_zalacznik/9001/1'
const SECOND_FILE = 'wiadomosci/pobierz_zalacznik/9001/2'

describeContract('inbox', (context) => {
  const download = async (path: string) => buffer(await context.client.inbox.getFile(path) as Readable)

  it('listInbox', async () => {
    await expect(context.client.inbox.listInbox(5)).resolves.toEqual([
      {
        id: 9001,
        user: 'Kowal Jan (Nauczyciel)',
        title: 'Wycieczka & zgoda',
        date: '2026-01-05 12:00:00',
        read: false,
        hasAttachments: true,
      },
      {
        id: 9002,
        user: 'Nowak Zofia',
        title: 'Zebranie',
        date: '2026-01-04 08:30:00',
        read: true,
        hasAttachments: false,
      },
    ])
    await expect(context.client.inbox.listInbox(7)).resolves.toEqual([])
  })

  it('getMessage with attachments', async () => {
    await expect(context.client.inbox.getMessage(5, 9001)).resolves.toEqual({
      title: 'Wycieczka & zgoda',
      url: 'wiadomosci/1/5/9001',
      id: 9001,
      folderId: 5,
      date: '2026-01-05 12:00:00',
      user: 'Kowal Jan (Nauczyciel)',
      content: 'Dzień dobry,\nproszę o zgodę.',
      html: ' Dzień dobry,<br>proszę o <b>zgodę</b>. ',
      read: false,
      files: [
        { name: 'zgoda.pdf', path: FIRST_FILE },
        { name: 'plan wycieczki.docx', path: SECOND_FILE },
      ],
    })
  })

  it('getMessage from the sent folder has no user', async () => {
    await expect(context.client.inbox.getMessage(6, 9003)).resolves.toMatchObject({
      title: 'Wysłana',
      date: '2026-01-03 09:00:00',
      user: '',
      read: true,
      files: [],
    })
  })

  it('getMessage resolves with 0 for an unknown message', async () => {
    await expect(context.client.inbox.getMessage(5, 1)).resolves.toBe(0)
  })

  it('listAnnouncements', async () => {
    await expect(context.client.inbox.listAnnouncements()).resolves.toEqual([
      {
        title: 'Dzień "otwarty"',
        user: 'Dyrektor',
        date: '2026-01-02',
        content: 'Zapraszamy!\nOd 10.',
      },
      {
        title: 'Ferie',
        user: 'Sekretariat',
        date: '2026-01-01',
        content: 'Wolne.',
      },
    ])
  })

  it('removeMessage', async () => {
    await expect(context.client.inbox.removeMessage(9002)).resolves.toBe('Wiadomość została usunięta')

    expect(context.fake.requests.at(-1)?.fields).toEqual([
      ['tak', 'Tak'],
      ['id', '1'],
      ['Wid', '9002'],
      ['poprzednia', '6'],
    ])
    await expect(context.client.inbox.listInbox(5)).resolves.toHaveLength(1)
  })

  it('removeMessage rejects without a confirmation', async () => {
    await expect(context.client.inbox.removeMessage(1)).rejects.toThrow('Confirmation message not found')
  })

  it.each([
    [null, []],
    [
      [1, 2],
      [
        ['Wid[]', '1'],
        ['Wid[]', '2'],
      ],
    ],
  ])('removeMessage(%j) sends the form', async (id, expected) => {
    await expect(context.client.inbox.removeMessage(id as unknown as number)).rejects.toThrow('Confirmation message not found')
    expect(context.fake.requests.at(-1)?.fields.filter(([name]) => name.startsWith('Wid'))).toEqual(expected)
  })

  it('listReceivers rejects null arguments', async () => {
    await expect(context.client.inbox.listReceivers(null as unknown as number)).rejects.toThrow(TypeError)
  })

  it('sendMessage to one recipient', async () => {
    await expect(context.client.inbox.sendMessage(1002, 'Tytuł', 'Treść\n& reszta')).resolves.toBe('Wiadomość została wysłana')
    expect(context.fake.sent).toEqual([
      {
        recipients: ['1002'],
        title: 'Tytuł',
        content: 'Treść\n& reszta',
      },
    ])
  })

  it('sendMessage to a one-element list looks like a single recipient', async () => {
    await context.client.inbox.sendMessage([1002], 'a', 'b')
    expect(context.fake.requests.at(-1)?.fields[0]).toEqual(['DoKogo', '1002'])
  })

  it('sendMessage to many recipients', async () => {
    await context.client.inbox.sendMessage([1002, 1003], 'Tytuł', 'Treść')

    expect(context.fake.sent).toEqual([
      {
        recipients: ['1002', '1003'],
        title: 'Tytuł',
        content: 'Treść',
      },
    ])
    expect(context.fake.requests.map(({ method, path }) => `${method} ${path}`)).toEqual([
      'GET /wiadomosci/2/5',
      'POST /wiadomosci/5',
    ])
  })

  it('sendMessage rejects without recipients or a confirmation', async () => {
    await expect(context.client.inbox.sendMessage([], 'a', 'b')).rejects.toThrow('No recipients specified')
    expect(context.fake.requests).toHaveLength(0)
    await expect(context.client.inbox.sendMessage(5, 'a', 'b')).rejects.toThrow('Message sending failed or no confirmation received')
  })

  it('listReceivers', async () => {
    const receivers = await context.client.inbox.listReceivers()

    expect(receivers).toEqual({
      wychowawca: [
        { id: 1001, user: 'Żółć Ewa', type: 'wychowawca' },
      ],
      nauczyciel: [
        { id: 1002, user: 'Kowal Jan', type: 'nauczyciel' },
        { id: 1003, user: 'Nowak Zofia (matematyka)', type: 'nauczyciel' },
      ],
      bibliotekarz: [],
      sekretariat: [
        { id: 1004, user: 'Sekretariat', type: 'sekretariat' },
      ],
      admin: [
        { id: 1005, user: 'Administrator', type: 'admin' },
      ],
      rodzic: [
        { id: 1006, user: 'Testowa Anna', type: 'rodzic' },
        { id: 1007, user: 'Testowy Adam', type: 'rodzic' },
      ],
    })
    expect(Object.keys(receivers)).toEqual([
      'wychowawca',
      'nauczyciel',
      'bibliotekarz',
      'sekretariat',
      'admin',
      'rodzic',
    ])
  })

  it('listReceivers passes the group, virtual classes and the class of parents', async () => {
    await context.client.inbox.listReceivers(12, true)

    const forms = context.fake.requests.filter(({ path }) => path === '/getRecipients').map(({ fields }) => fields)
    const common = (type: string) => [
      ['typAdresata', type],
      ['poprzednia', '5'],
      ['tabZaznaczonych', ''],
      ['czyWirtualneKlasy', 'true'],
      ['idGrupy', '12'],
    ]

    expect(forms).toHaveLength(6)
    expect(forms).toContainEqual(common('nauczyciel'))
    expect(forms).toContainEqual([
      ...common('rodzic'),
      ['klasa_rada_rodzicow', '4321'],
      ['klasa_opiekunowie', '4321'],
      ['klasa_rodzice', '4321'],
    ])
  })

  it('listReceivers skips parents when the class is unknown', async () => {
    context.fake.respond('GET /wiadomosci/2/5', composePage('csrf-token-123', 0))

    await expect(context.client.inbox.listReceivers()).resolves.not.toHaveProperty('rodzic')
  })

  it('listReceivers rejects without a CSRF token', async () => {
    context.fake.respond('GET /wiadomosci/2/5', layout(''))

    await expect(context.client.inbox.listReceivers()).rejects.toThrow('CSRF token not found in page')
  })

  it('listReceivers rejects without session cookies', async () => {
    context.fake.respond('GET /wiadomosci/2/5', composePage('csrf-token-123', 1))
    await context.client.cookie.removeAllCookies()

    await expect(context.client.inbox.listReceivers()).rejects.toThrow('Required cookies not found')
  })

  it('getFile served directly', async () => {
    await expect(download(FIRST_FILE)).resolves.toEqual(fileContents('file-1'))
  })

  it('getFile introduces itself like a browser', async () => {
    await download(FIRST_FILE)

    const agents = new Set(context.fake.requests.map(({ headers }) => headers['user-agent']?.split('/')[0]))

    expect([...agents]).toEqual([
      'Mozilla',
    ])
  })

  it('getMessage counts lines written as <br> followed by a newline once', async () => {
    context.fake.messages[0]!.html = 'a<br />\nb<br><br>c'

    const message = await context.client.inbox.getMessage(5, 9001)

    expect(message && message.content).toBe('a\nb\n\nc')
  })

  it('getFile returns a stream which can be piped', async () => {
    const stream = await context.client.inbox.getFile(FIRST_FILE)

    expect(stream.pipe).toBeTypeOf('function')
    stream.destroy()
  })

  it('getFile waits until the file is ready', async () => {
    context.fake.pendingFileChecks = 3

    await expect(download(SECOND_FILE)).resolves.toEqual(fileContents('key-2'))
    expect(context.fake.requests.filter(({ path }) => path.includes('CSCheckKey'))).toHaveLength(4)
  })

  it('getFile accepts a plain text readiness reply', async () => {
    context.fake.respond('POST sandbox.librus.pl/index.php', '<b>ready</b>')

    await expect(download(SECOND_FILE)).resolves.toEqual(fileContents('key-2'))
  })

  it.each([
    [2, 2],
    [1.9, 1],
    ['3', 3],
    [0, 10],
    [-1, 10],
    [Number.NaN, 10],
    [undefined, 10],
    [1000, 100],
  ])('getFile with filePollAttempts %s gives up after %s checks', async (filePollAttempts, expected) => {
    context.fake.pendingFileChecks = 1000
    context.client.options.filePollAttempts = filePollAttempts as number

    await expect(download(SECOND_FILE)).rejects.toThrow(`Attachment was not ready after ${expected} attempts.`)
    expect(context.fake.requests.filter(({ path }) => path.includes('CSCheckKey'))).toHaveLength(expected)
  })

  it.each([
    ['https://example.com/GetFile/1', 'Attachment URL must use HTTPS on a librus.pl host.'],
    ['http://sandbox.librus.pl/GetFile/1', 'Attachment URL must use HTTPS on a librus.pl host.'],
    ['https://evil-librus.pl/GetFile/1', 'Attachment URL must use HTTPS on a librus.pl host.'],
    ['https://sandbox.librus.pl:444/GetFile/1', 'Attachment URL must use HTTPS on a librus.pl host.'],
    ['https://sandbox.librus.pl/index.php', 'Attachment redirect did not contain a single-use key.'],
  ])('getFile refuses a redirect to %s', async (location, message) => {
    context.fake.respond(`GET /${FIRST_FILE}`, {
      status: 302,
      headers: { location },
    })

    await expect(context.client.inbox.getFile(FIRST_FILE)).rejects.toThrow(message)
  })

  it('getFile rejects without a redirect', async () => {
    await expect(context.client.inbox.getFile('wiadomosci/5')).rejects.toThrow('Attachment response did not contain a redirect location.')
  })

  it('getFile throws synchronously for a foreign URL', () => {
    expect(() => context.client.inbox.getFile('https://example.com/file')).toThrow('Attachment URL must use HTTPS on a librus.pl host.')
  })

  const messageRow = (id: number) => `<tr><td></td><td></td><td><a href="/wiadomosci/1/5/${id}/f0">Kowal Jan</a></td>
    <td style="font-weight: bold"><a href="/wiadomosci/1/5/${id}/f0">Tytuł</a></td><td>2026-01-01</td><td></td></tr>`
  const folderPage = (rows: string, pagination = '') => layout(`<table class="container-message"><tbody><tr><td>
    ${pagination}<table class="decorated stretch"><tbody>${rows}</tbody></table></td></tr></tbody></table>`)

  it('listInbox of an empty folder', async () => {
    context.fake.respond('GET /wiadomosci/5', folderPage('<tr class="line0"><td colspan="6"> Brak wiadomości </td></tr>'))

    await expect(context.client.inbox.listInbox(5)).resolves.toEqual([])
  })

  it('listInbox with a page number', async () => {
    context.fake.respond('POST /wiadomosci/1/5', folderPage(messageRow(1), '<div class="pagination"><span>Strona&nbsp;2&nbsp;z&nbsp;2</span></div>'))

    await expect(context.client.inbox.listInbox(5, 2)).resolves.toMatchObject([
      { id: 1, read: false },
    ])
    expect(context.fake.requests[0]?.fields).toEqual([
      ['numer_strony105', '1'],
      ['porcjowanie_pojemnik105', '105'],
    ])

    // Librus repeats the last page.
    await expect(context.client.inbox.listInbox(5, 3)).resolves.toEqual([])
  })

  it('listInbox after the only page', async () => {
    context.fake.respond('POST /wiadomosci/1/5', folderPage(messageRow(1)))

    await expect(context.client.inbox.listInbox(5, 2)).resolves.toEqual([])
  })
})
