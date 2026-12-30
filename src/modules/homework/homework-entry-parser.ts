import type { Element, LibrusDocument } from '../../types/index.js'
import type { HomeworkEntry } from './types.js'
import { RowCells } from '../../utils/row-cells.js'
import { extract } from '../../utils/text.js'

/**
 * Parse a row of the homework table.
 *
 * @param $   Homework page
 * @param row Table row
 * @returns Homework
 */
export function parseHomework($: LibrusDocument, row: Element): HomeworkEntry {
  const cells = new RowCells($, row)
  const onclick = cells.at(9).children('input').attr('onclick')

  return {
    id: Number.parseInt(extract(onclick, /\/podglad\/(\d*)/)),
    subject: cells.text(0),
    user: cells.text(1),
    title: cells.text(2),
    type: cells.text(3),
    from: cells.text(4),
    to: cells.text(6),
    status: cells.text(8),
  }
}
