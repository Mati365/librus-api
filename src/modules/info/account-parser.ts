import type { LibrusDocument } from '../../types/index.js'
import type { AccountInfo } from './types.js'

/**
 * Parse the account page.
 *
 * @param $ Account page
 * @returns Student and account
 */
export function parseAccount($: LibrusDocument): AccountInfo {
  const readRow = (index: number): string =>
    $(`#body > div > div > table > tbody > tr:nth-child(${index}) > td`).trim()

  return {
    student: {
      nameSurname: readRow(1),
      class: readRow(2),
      index: readRow(3),
      educator: readRow(4),
    },
    account: {
      nameSurname: readRow(7),
      login: readRow(8),
    },
  }
}
