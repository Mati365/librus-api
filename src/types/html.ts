import type { BasicAcceptedElems, Cheerio, CheerioAPI, load } from 'cheerio'

/** Cheerio document whose selections have a few additional helpers */
export interface LibrusDocument extends CheerioAPI {
  (selector?: BasicAcceptedElems<AnyNode>): DocumentSelection
}

export interface DocumentSelection extends Cheerio<AnyNode> {
  /** Text without surrounding whitespace */
  trim: () => string
  /** Whether the text is "tak" */
  makeBoolean: () => boolean
}

export type Parser<T> = ($: LibrusDocument, element: Element, index: number, elements: Element[]) => T

export type Truthy<T> = Exclude<T, false | 0 | '' | null | undefined>

// Derived, because cheerio does not export its node types.
export type AnyNode = Exclude<Parameters<typeof load>[0], string | Uint8Array | readonly unknown[]>
export type Element = Extract<AnyNode, { attribs: unknown }>
