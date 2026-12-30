import type { DocumentSelection, Element, LibrusDocument, Parser, Truthy } from '../types/index.js'
import { load } from 'cheerio'
import { makeBoolean } from './text.js'

/**
 * Parse HTML and add utility functions to its selections.
 *
 * @param html Page or its fragment
 * @returns Cheerio document
 */
export function loadDocument(html: string): LibrusDocument {
  const $ = load(html) as LibrusDocument
  const selection = $.prototype as unknown as DocumentSelection

  selection.trim = function () {
    return this.text().trim()
  }

  selection.makeBoolean = function () {
    return makeBoolean(this.trim())
  }

  return $
}

/**
 * Map elements matching a CSS path, dropping falsy results.
 *
 * @param $       Document
 * @param parser  Called for every element
 * @param cssPath CSS path to the elements
 * @returns Truthy results of the parser
 */
export function arrayMapper<T>($: LibrusDocument, parser: Parser<T>, cssPath: string): Truthy<T>[] {
  const elements = $(cssPath).toArray() as Element[]

  return elements
    .map((element, index) => parser($, element, index, elements))
    .filter((value): value is Truthy<T> => Boolean(value))
}
