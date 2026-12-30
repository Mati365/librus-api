import type { Element, LibrusDocument } from '../../types/index.js'
import type { PointSemester, SubjectPointGrades } from './types.js'
import { RowCells } from '../../utils/row-cells.js'
import { parseGrades } from './grade-parser.js'

/**
 * Parse a row of the point grades table.
 *
 * @param $   Grades page
 * @param row Table row
 * @returns Subject
 */
export function parsePointGrades($: LibrusDocument, row: Element): SubjectPointGrades {
  const cells = new RowCells($, row)

  const parseSemester = (column: number): PointSemester => ({
    grades: parseGrades($, cells.at(column)),
    result: parseResult(cells.text(column + 1)),
  })

  return {
    name: cells.text(1),
    semester: [
      parseSemester(2),
      parseSemester(4),
    ],
    result: parseResult(cells.text(6)),
  }
}

/**
 * Parse a result of a semester or a year.
 *
 * @param text Text of the cell, a dash without a result
 * @returns Result as shown by Librus, or `null`
 */
function parseResult(text: string): string | null {
  return text === '' || text === '-'
    ? null
    : text
}
