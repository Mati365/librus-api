import type { Cheerio } from 'cheerio'
import type { AnyNode } from '../types/index.js'
import { textWithLF } from './text.js'

/**
 * Name the values from the second column of a table.
 *
 * @example
 * // <tr><td>Id:</td><td>23</td></tr>
 * // <tr><td>Name:</td><td>test</td></tr>
 * mapTableValues(table, ['id', 'name'])
 * // => { id: '23', name: 'test' }
 *
 * @param table Table
 * @param keys  Names of consecutive rows
 * @returns Values by name, `undefined` for missing rows
 */
export function mapTableValues<K extends string>(table: Cheerio<AnyNode>, keys: readonly K[] = []): Record<K, string> {
  const values = table
    .find('tr td:nth-child(2)')
    .toArray()
    .map(cell => textWithLF(cell))

  const entries = keys.map((key, index) => [key, values[index]])

  return Object.fromEntries(entries) as Record<K, string>
}

/**
 * Parse a table of headers and values to an object.
 *
 * @param table Table
 * @param keys  Result keys by header text, rows with other headers are skipped
 * @returns Values of the rows present in the table
 */
export function tableValues<K extends string>(
  table: Cheerio<AnyNode>,
  keys: Readonly<Record<string, K>>,
): Partial<Record<K, string>> {
  const headers = table.find('tbody th').toArray().map(cell => textWithLF(cell))
  const values = table.find('tbody td').toArray().map(cell => textWithLF(cell))

  const entries = headers
    .map((header, index) => [keys[header], values[index]])
    .filter(([key]) => key !== undefined)

  return Object.fromEntries(entries) as Partial<Record<K, string>>
}
