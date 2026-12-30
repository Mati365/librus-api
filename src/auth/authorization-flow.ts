import type { AxiosInstance, AxiosResponse } from 'axios'
import type { Credentials } from '../types/index.js'
import type { AuthorizationTarget } from '../utils/urls.js'
import { page_url } from '../config.js'
import { safeAuthorizationUrl } from '../utils/urls.js'

const API_URL = 'https://api.librus.pl'
const PORTAL_URL = `${page_url}/loguj/portalRodzina`
const MAX_REDIRECTS = 10

const LOGIN_FORM: AuthorizationTarget = { hostname: 'api.librus.pl', path: '/OAuth/Authorization' }
const SYNERGIA_PORTAL: AuthorizationTarget = { hostname: 'synergia.librus.pl', path: '/loguj/portalRodzina' }

/** Signs in to Synergia through the Librus OAuth pages, like a browser would. */
export class AuthorizationFlow {
  /**
   * @param caller HTTP client, its cookie jar receives the session
   */
  constructor(private readonly caller: AxiosInstance) {}

  /**
   * Go through the whole flow.
   *
   * @param credentials Librus login and password
   */
  async signIn(credentials: Credentials): Promise<void> {
    const loginUrl = await this.openLoginForm()
    const continuation = await this.submitCredentials(loginUrl, credentials)

    await this.followRedirects(continuation, loginUrl)
  }

  /**
   * Establish sessions on both hosts and open the login form.
   *
   * Redirects are followed by hand to preserve the OAuth state they carry;
   * following them automatically ends with an invalid_request response.
   *
   * @returns URL of the login form
   */
  private async openLoginForm(): Promise<string> {
    const portal = await this.getPage(PORTAL_URL, 'https://portal.librus.pl/')
    const authorizationUrl = safeAuthorizationUrl(requireLocation(portal), PORTAL_URL, [LOGIN_FORM])

    const authorization = await this.getPage(authorizationUrl, PORTAL_URL)
    const loginUrl = safeAuthorizationUrl(requireLocation(authorization), authorizationUrl, [LOGIN_FORM])

    await this.getPage(loginUrl, authorizationUrl)

    return loginUrl
  }

  /**
   * Send the login form with the headers of the Librus browser client.
   *
   * @param loginUrl          URL of the login form
   * @param credentials       Librus login and password
   * @param credentials.login Login
   * @param credentials.pass  Password
   * @returns Path or URL of the next page
   */
  private async submitCredentials(loginUrl: string, { login, pass }: Credentials): Promise<string> {
    const response = await this.caller.postForm<LoginResponse | null>(
      loginUrl,
      { action: 'login', login, pass },
      {
        headers: {
          'x-baner': createBannerHeader(),
          'X-Requested-With': 'XMLHttpRequest',
          'Accept': 'application/json, text/javascript, */*; q=0.01',
          'Referer': loginUrl,
          'Origin': API_URL,
        },
        maxRedirects: 0,
        validateStatus: isSuccessOrRedirect,
      },
    )

    const continuation = locationOf(response) || response.data?.goTo

    if (!continuation) {
      throw new Error(response.data?.errors?.[0]?.message ?? 'Librus login did not provide a continuation URL.')
    }

    return continuation
  }

  /**
   * Follow a limited number of redirects, checking each of them.
   *
   * @param target Path or URL of the first page
   * @param base   URL of the page which leads there
   */
  private async followRedirects(target: string, base: string): Promise<void> {
    let referer = base
    let url = safeAuthorizationUrl(target, base, [LOGIN_FORM, SYNERGIA_PORTAL])

    for (let hop = 0; hop < MAX_REDIRECTS; hop += 1) {
      const response = await this.getPage(url, referer)
      const location = locationOf(response)

      if (response.status < 300 || !location) {
        return
      }

      referer = url
      url = safeAuthorizationUrl(location, url, [LOGIN_FORM, SYNERGIA_PORTAL])
    }

    throw new Error('Librus authorization exceeded the redirect limit.')
  }

  /**
   * Request a page without following redirects.
   *
   * @param url     Page URL
   * @param referer URL of the previous page
   * @returns Response
   */
  private getPage(url: string, referer: string): Promise<AxiosResponse> {
    return this.caller.get(url, {
      headers: { Referer: referer },
      maxRedirects: 0,
      validateStatus: isSuccessOrRedirect,
    })
  }
}

/**
 * Tell whether a response belongs to a working sign-in flow.
 *
 * @param status HTTP status
 * @returns Whether it is a success or a redirect
 */
function isSuccessOrRedirect(status: number): boolean {
  return status >= 200 && status < 400
}

/**
 * Read where a response redirects to.
 *
 * @param response Response
 * @returns Path or URL, `undefined` without a redirect
 */
function locationOf(response: AxiosResponse): string | undefined {
  return response.headers.location as string | undefined
}

/**
 * Read where a response redirects to, which it has to do.
 *
 * @param response Response
 * @returns Path or URL
 */
function requireLocation(response: AxiosResponse): string {
  const location = locationOf(response)

  if (!location) {
    throw new Error('Librus authorization response had no redirect location.')
  }

  return location
}

/**
 * Create the x-baner header, which Librus expects to contain a random value and
 * a timestamp with characters shifted by 20 code points.
 *
 * @returns Header value
 */
function createBannerHeader(): string {
  return [
    Math.random(),
    Date.now(),
  ].map(shiftCharacters).join('_')
}

/**
 * Shift characters of a number by 20 code points.
 *
 * @param value Number
 * @returns Encoded text
 */
function shiftCharacters(value: number): string {
  return Array
    .from(String(value), character => String.fromCharCode(character.charCodeAt(0) + 20))
    .join('')
}

interface LoginResponse {
  goTo?: string
  errors?: { message?: string }[]
}
