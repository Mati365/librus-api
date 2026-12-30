import type { AnyNode, DocumentSelection, Element, LibrusDocument } from '../types/index.js'

/** Cells of a single table row, read by their position. */
export class RowCells {
  private readonly cells: AnyNode[]

  /**
   * @param $   Document
   * @param row Table row
   */
  constructor(private readonly $: LibrusDocument, row: Element) {
    this.cells = $(row).children('td').toArray()
  }

  /**
   * Select a cell.
   *
   * @param index Position counted from 0
   * @returns Selection, empty when there is no such cell
   */
  at(index: number): DocumentSelection {
    return this.$(this.cells[index])
  }

  /**
   * Read a cell.
   *
   * @param index Position counted from 0
   * @returns Trimmed text, empty when there is no such cell
   */
  text(index: number): string {
    return this.at(index).trim()
  }

  /**
   * Read the last cells of the row.
   *
   * @param count Number of cells
   * @returns Trimmed texts
   */
  lastTexts(count: number): string[] {
    return this.cells.slice(-count).map(cell => this.$(cell).trim())
  }
}
