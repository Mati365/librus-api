import type { DocumentSelection, Element, LibrusDocument } from '../../types/index.js'
import type { InboxEntry } from './types.js'
import { RowCells } from '../../utils/row-cells.js'
import { extract } from '../../utils/text.js'

/**
 * Parse a row of the message list.
 *
 * @param $   Page of a folder
 * @param row Table row
 * @returns Message without its content, or `null` for the row shown in an empty folder
 */
export function parseInboxEntry($: LibrusDocument, row: Element): InboxEntry | null {
  const cells = new RowCells($, row)
  const href = cells.at(3).find('a').attr('href') ?? cells.at(2).find('a').attr('href')

  if (href === undefined && cells.text(0) === 'Brak wiadomości') {
    return null
  }

  // /wiadomosci/1/<folder>/<message>/f0
  const [, , , , messageId = ''] = extract(href, /(.*)/s).split('/')

  return {
    id: Number.parseInt(messageId),
    user: cells.text(2),
    title: cells.text(3),
    date: cells.text(4),
    read: ![
      cells.at(2),
      cells.at(3),
    ].some(isBold),
    hasAttachments: cells.at(1).find('img').length > 0,
  }
}

/**
 * Tell whether a cell is bold, like the ones of unread messages.
 *
 * @param cell Table cell
 * @returns Whether it is bold
 */
function isBold(cell: DocumentSelection): boolean {
  return /font-weight:\s*bold/.test(cell.attr('style') ?? '')
}
