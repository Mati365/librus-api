import type { Readable } from 'node:stream'
import type { LibrusDocument, OrMissing } from '../../types/index.js'
import type { Announcement, InboxEntry, Message, ReceiversByType } from './types.js'
import { page_url } from '../../config.js'
import { arrayMapper, loadDocument } from '../../utils/document.js'
import { createForm } from '../../utils/form.js'
import { Resource } from '../resource.js'
import { parseAnnouncement } from './announcement-parser.js'
import { parseInboxEntry } from './inbox-entry-parser.js'
import { MessageParser } from './message-parser.js'
import { ReceiversLoader } from './receivers-loader.js'

/** Messages and announcements */
export class Inbox extends Resource {
  /**
   * Get a message.
   *
   * @see https://synergia.librus.pl/wiadomosci/1
   * @param folderId  Folder ID, 5 for received and 6 for sent messages
   * @param messageId Message ID
   * @returns Message, or 0 when there is no such message
   */
  getMessage(folderId: number, messageId: number): Promise<OrMissing<Message>> {
    const url = `wiadomosci/1/${folderId}/${messageId}`

    return this.api._singleMapper(
      url,
      'table.stretch.container-message td.message-folders+td',
      ($, element) => ({
        ...new MessageParser($, element).parse(),
        url,
        id: messageId,
        folderId,
      }),
    )
  }

  /**
   * Download an attachment.
   *
   * @param path Path from `files` of a message
   * @returns Stream with the content
   */
  getFile(path: string): Promise<Readable> {
    return this.api._getFile(path)
  }

  /**
   * Remove a message.
   *
   * @see https://synergia.librus.pl/wiadomosci
   * @param messageId Message ID
   * @returns Confirmation shown by Librus
   */
  async removeMessage(messageId: number | string): Promise<string> {
    const form = createForm({
      tak: 'Tak',
      id: 1,
      Wid: messageId,
      poprzednia: 6,
    })
    const response = await this.api._send(caller => caller.post<string>(`${page_url}/wiadomosci`, form))
    const confirmation = readConfirmation(loadDocument(response.data))

    if (!confirmation) {
      throw new Error('Confirmation message not found')
    }

    return confirmation
  }

  /**
   * Send a message.
   *
   * @see https://synergia.librus.pl/wiadomosci/2/5
   * @param userIds ID of a recipient or an array of them
   * @param title   Message title
   * @param content Message content
   * @returns Confirmation shown by Librus
   */
  async sendMessage(
    userIds: number | string | readonly (number | string)[],
    title: string,
    content: string,
  ): Promise<string> {
    const recipients = createRecipientFields([userIds].flat())

    await this.api._request('GET', 'wiadomosci/2/5')

    const page = await this.api._request('POST', 'wiadomosci/5', {
      ...recipients,
      temat: title,
      tresc: content,
      poprzednia: 6,
      wyslij: 'Wyślij',
    })

    const confirmation = readConfirmation(page)

    if (!confirmation.includes('została wysłana')) {
      throw new Error('Message sending failed or no confirmation received')
    }

    return confirmation
  }

  /**
   * List people who can be written to.
   *
   * @see https://synergia.librus.pl/wiadomosci/2/5
   * @param groupId          Group ID
   * @param isVirtualClasses Whether to include virtual classes
   * @returns Receivers by type
   */
  listReceivers(groupId: number | string = 0, isVirtualClasses = false): Promise<ReceiversByType> {
    return new ReceiversLoader(this.api, groupId, isVirtualClasses).load()
  }

  /**
   * List messages in a folder.
   *
   * @see https://synergia.librus.pl/wiadomosci
   * @param folderId Folder ID, 5 for received and 6 for sent messages
   * @param page     Page number, the first one has the latest messages
   * @returns Messages without their content, none after the last page
   */
  async listInbox(folderId: number, page = 1): Promise<InboxEntry[]> {
    const $ = page > 1
      ? await this.api._request('post', `wiadomosci/1/${folderId}`, createForm({
          numer_strony105: page - 1,
          porcjowanie_pojemnik105: 105,
        }))
      : await this.api._request('get', `wiadomosci/${folderId}`)

    if (page > countPages($)) {
      return []
    }

    return arrayMapper($, parseInboxEntry, 'table.container-message table.decorated.stretch tbody tr')
  }

  /**
   * List school announcements.
   *
   * @see https://synergia.librus.pl/ogloszenia
   * @returns Announcements
   */
  listAnnouncements(): Promise<Announcement[]> {
    return this.api._mapper(
      'ogloszenia',
      'div#body div.container-background table.decorated',
      parseAnnouncement,
    )
  }
}

/**
 * Read the confirmation of an operation.
 *
 * @param $ Page shown after the operation
 * @returns Text of the confirmation, empty without one
 */
function readConfirmation($: LibrusDocument): string {
  return $('.green.container').trim()
}

/**
 * Create form fields with recipients, named differently for one and for many.
 *
 * @param ids IDs of recipients
 * @returns Form fields
 */
function createRecipientFields(ids: readonly (number | string)[]): Record<string, number | string | undefined> {
  if (ids.length === 0) {
    throw new Error('No recipients specified')
  }

  if (ids.length === 1) {
    return { DoKogo: ids[0] }
  }

  return Object.fromEntries(ids.map((id, index) => [
    `DoKogo[${index}]`,
    id.toString(),
  ]))
}

/**
 * Read the number of pages from a text such as "Strona 1 z 5".
 *
 * @param $ Page of a folder
 * @returns Number of pages
 */
function countPages($: LibrusDocument): number {
  const [, count = '1'] = $('div.pagination > span').text().match(/z\s*(\d+)/) ?? []

  return Number.parseInt(count)
}
