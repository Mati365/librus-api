import type { Cheerio } from 'cheerio'
import type { AnyNode, Element, LibrusDocument } from '../../types/index.js'
import type { Attachment, Message } from './types.js'
import { mapTableValues } from '../../utils/tables.js'
import { extract, textWithLF } from '../../utils/text.js'

/** Reads the page of a message. */
export class MessageParser {
  private readonly root: Cheerio<AnyNode>

  /**
   * @param $       Page of the message
   * @param element Element with the message
   */
  constructor(private readonly $: LibrusDocument, element: Element) {
    this.root = $(element)
  }

  /**
   * Parse the page.
   *
   * @returns Everything that can be read from the page itself
   */
  parse(): ParsedMessage {
    const { user = '', title, date } = this.parseHeader()
    const content = this.root.find('.container-message-content')

    return {
      title,
      date,
      user,
      content: content.toArray().map(part => textWithLF(part)).join(''),
      html: content.html(),
      read: this.root.find('td.left').last().text().trim() !== 'NIE',
      files: this.parseAttachments(),
    }
  }

  /**
   * Parse the table above the content. Sent messages have no sender there.
   *
   * @returns Header fields
   */
  private parseHeader(): MessageHeader {
    const table = this.root.find('table:nth-child(2)')
    const hasSender = table.find('b').first().text().trim() === 'Nadawca'

    return mapTableValues(table, hasSender
      ? ['user', 'title', 'date']
      : ['title', 'date'])
  }

  /**
   * Pair names of attachments with their download links.
   *
   * @returns Attachments
   */
  private parseAttachments(): Attachment[] {
    const names = this.root
      .find('img[src*=filetype]')
      .toArray()
      .map(icon => this.$(icon).parent().text().trim())

    const paths = this.root
      .find('img[src*=download]')
      .toArray()
      .map(icon => extract(this.$(icon).attr('onclick'), /([^"]+wiadomosci[^"]+)/))
      .map(path => path.replace(/\\/g, '').replace(/^\//, ''))

    return names.map((name, index) => ({ name, path: paths[index]! }))
  }
}

export type ParsedMessage = Omit<Message, 'url' | 'id' | 'folderId'>

interface MessageHeader {
  user?: string
  title: string
  date: string
}
