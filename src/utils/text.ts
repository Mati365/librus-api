import type { AnyNode } from '../types/index.js'
import { load } from 'cheerio'

/**
 * Convert the Librus "Tak" / "Nie" to a boolean.
 *
 * @param status Text shown by Librus
 * @returns `true` for "tak" in any letter case
 */
export function makeBoolean(status: string): boolean {
  return status.toLowerCase() === 'tak'
}

/**
 * Read text like `text().trim()`, but turn `<br>` into newlines.
 *
 * @param elem Element or HTML
 * @returns Text, or `undefined` when there is nothing to read
 */
export function textWithLF(elem: AnyNode | string): string
export function textWithLF(elem: AnyNode | string | undefined): string | undefined
export function textWithLF(elem: AnyNode | string | undefined): string | undefined {
  if (!elem) {
    return undefined
  }

  const $ = load('')
  const html = typeof elem === 'string'
    ? elem
    : $(elem).html() ?? ''

  return $('<div>')
    // A newline in the source right after the tag does not start another line.
    .html(html.replace(/<br\s*\/?>(?:\r?\n)?/gi, '\n'))
    .text()
    .replace(/[ \t]*\n[ \t]*/g, '\n')
    .trim()
}

/**
 * Extract a part of a text which has to be there.
 *
 * @param text    Text to search, usually an attribute
 * @param pattern Pattern with one capturing group
 * @returns Content of the group
 * @throws {TypeError} When the page looks different than expected
 */
export function extract(text: string | undefined, pattern: RegExp): string {
  const value = text?.match(pattern)?.[1]

  if (value === undefined) {
    throw new TypeError(`Unexpected Librus page: "${text}" does not match ${pattern}`)
  }

  return value
}
