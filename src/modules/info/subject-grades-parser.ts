import type { AnyNode, Element, LibrusDocument } from '../../types/index.js'
import type { Grade, Semester, SubjectGrades } from './types.js'
import { RowCells } from '../../utils/row-cells.js'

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
    const boxes = this.cells.at(column).find('span.grade-box').toArray()

    return {
      grades: boxes.map(box => this.parseGrade(box)),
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

  /**
   * Parse a single grade.
   *
   * @param box Box with a link to the grade
   * @returns Grade
   */
  private parseGrade(box: AnyNode): Grade {
    const link = this.$(box).find('a').first()
    const href = link.attr('href') ?? ''
    const title = link.attr('title') ?? ''

    return {
      id: Number.parseInt(href.slice(href.lastIndexOf('/') + 1)),
      info: title.replace(/<\s*br\s*(?:\/\s*)?>/g, '\n'),
      // Asterisks mark corrected grades.
      value: link.text().trim().replace(/\*+$/, '').trim(),
    }
  }
}
