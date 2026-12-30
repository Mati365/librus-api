/**
 * Details of a single item. Resolves with `0` when Librus shows a page without
 * them, e.g. because the item does not exist.
 */
export type OrMissing<T> = T | 0
