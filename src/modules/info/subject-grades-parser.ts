import type { Element, LibrusDocument } from '../../types/index.js'
import type { Semester, SubjectGrades } from './types.js'
import { RowCells } from '../../utils/row-cells.js'
import { parseGrades } from './grade-parser.js'

/** Reads a row of the grades table. */
export class SubjectGradesParser {
  private readonly cells: RowCells

  /**
   * @param $   Grades page
   * @param row Table row
   */
  constructor(private readonly $: LibrusDocument, row: Element) {
    this.cells = new RowCells($, row)
  }

  /**
   * Parse the row.
   *
   * @returns Subject, or `null` for a row without a name
   */
  parse(): SubjectGrades | null {
    const name = this.cells.text(1)

    if (!name) {
      return null
    }

    return {
      name,
      // Both semesters, then grades from the columns which follow them.
      semester: [2, 5, 6, 9].map(column => this.parseSemester(column)),
      tempAverage: this.parseAverage(8),
      average: this.parseAverage(9),
    }
  }

  /**
   * Parse grades followed by two averages.
   *
   * @param column Position of the cell with grades
   * @returns Semester
   */
  private parseSemester(column: number): Semester {
    return {
      grades: parseGrades(this.$, this.cells.at(column)),
      tempAverage: this.parseAverage(column + 1),
      average: this.parseAverage(column + 2),
    }
  }

  /**
   * Parse an average.
   *
   * @param column Position of the cell
   * @returns Average, `NaN` when not available
   */
  private parseAverage(column: number): number {
    return Number.parseFloat(this.cells.text(column).replace(',', '.'))
  }
}
