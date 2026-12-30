import type { Element, LibrusDocument } from '../../types/index.js'
import type { InboxEntry } from './types.js'
import { RowCells } from '../../utils/row-cells.js'
import { extract } from '../../utils/text.js'

/**
 * Parse a row of the message list.
 *
 * @param $   Page of a folder
 * @param row Table row
 * @returns Message without its content
 */
export function parseInboxEntry($: LibrusDocument, row: Element): InboxEntry {
  const cells = new RowCells($, row)
  // /wiadomosci/1/<folder>/<message>/f0
  const [, , , , messageId = ''] = extract(cells.at(3).find('a').attr('href'), /(.*)/s).split('/')

  return {
    id: Number.parseInt(messageId),
    user: cells.text(2),
    title: cells.text(3),
    date: cells.text(4),
    read: cells.at(2).attr('style') !== 'font-weight: bold;',
  }
}
