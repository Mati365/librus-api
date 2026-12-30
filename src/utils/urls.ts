/**
 * Resolve an attachment URL, refusing to send the session outside of Librus.
 *
 * @param value Path or URL
 * @param base  URL to resolve paths against
 * @returns Absolute URL
 */
export function safeLibrusUrl(value: string, base: string): string {
  const url = new URL(value, base)
  const isLibrusHost = url.hostname === 'librus.pl' || url.hostname.endsWith('.librus.pl')

  if (!isPlainHttps(url) || !isLibrusHost) {
    throw new Error('Attachment URL must use HTTPS on a librus.pl host.')
  }

  return url.toString()
}

/**
 * Resolve a URL of the sign-in flow, refusing to send credentials anywhere else.
 *
 * @param value          Path or URL
 * @param base           URL to resolve paths against
 * @param allowedTargets Pages which may be visited
 * @returns Absolute URL
 */
export function safeAuthorizationUrl(value: string, base: string, allowedTargets: readonly AuthorizationTarget[]): string {
  const url = new URL(value, base)
  const isAllowed = allowedTargets.some(target => isWithin(url, target))

  if (!isPlainHttps(url) || !isAllowed) {
    throw new Error('Unexpected Librus authorization URL.')
  }

  return url.toString()
}

/**
 * Check that a URL uses HTTPS on the default port and has no credentials.
 *
 * @param url URL to check
 * @returns Whether the URL is safe to use
 */
function isPlainHttps(url: URL): boolean {
  return url.protocol === 'https:' && !url.port && !url.username && !url.password
}

/**
 * Check that a URL points to a page or anything below it.
 *
 * @param url    URL to check
 * @param target Allowed page
 * @returns Whether the URL is allowed
 */
function isWithin(url: URL, target: AuthorizationTarget): boolean {
  const isSamePath = url.pathname === target.path || url.pathname.startsWith(`${target.path}/`)

  return url.hostname === target.hostname && isSamePath
}

export interface AuthorizationTarget {
  hostname: string
  path: string
}
