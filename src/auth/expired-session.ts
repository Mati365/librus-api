import type { AxiosResponse } from 'axios'
import { loadDocument } from '../utils/document.js'

const NO_ACCESS = 'Brak dostępu'

/**
 * Tell whether Librus answered with the page shown to signed-out users. It has
 * status 200, so it looks like a regular page without data.
 *
 * @param response Response
 * @returns Whether the session has expired, or never existed
 */
export function isSessionExpired(response: AxiosResponse<unknown>): boolean {
  const { data } = response

  // Most pages do not contain the text at all, so they are parsed only once.
  return typeof data === 'string'
    && data.includes(NO_ACCESS)
    && loadDocument(data)('h2.inside').text().includes(NO_ACCESS)
}
