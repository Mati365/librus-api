import type { AxiosInstance, AxiosResponse } from 'axios'
import type { Cookie, CookieJar } from 'tough-cookie'
import type { Credentials } from '../types/index.js'
import { isAxiosError } from 'axios'
import { page_url } from '../config.js'
import { AuthorizationFlow } from './authorization-flow.js'
import { isSessionExpired } from './expired-session.js'

const DENIAL_TIME = 24 * 60 * 60 * 1000

/** Decides when to sign in, also again after the session has expired. */
export class Session {
  // Private fields, so that logging the object does not reveal the password.
  #credentials: Credentials | undefined
  /** Last authorization, unless it has failed */
  #current: Promise<Cookie[]> | undefined
  /** Unfinished authorization with the stored credentials */
  #pending: Promise<Cookie[]> | undefined
  /** Error of the stored credentials, kept so that repeated calls do not lock the account */
  #rejection: unknown
  /** When a new session did not give access to a URL, e.g. of a module disabled by the school */
  readonly #denied = new Map<string | undefined, number>()

  /**
   * @param client      Client to sign in
   * @param credentials Account to sign in to on the first request
   */
  constructor(private readonly client: SessionClient, credentials?: Credentials) {
    this.#credentials = credentials
  }

  /**
   * Sign in with the stored credentials, joining an attempt in progress.
   *
   * @returns Cookies of the session
   */
  async authorize(): Promise<Cookie[]> {
    if (!this.#credentials) {
      throw new Error('Librus login and password are required.')
    }

    this.#pending ??= this.start(this.#credentials)
      .catch((error: unknown) => {
        this.#rejection = isWrongPassword(error)
          ? error
          : undefined

        throw error
      })
      .finally(() => {
        this.#pending = undefined
      })

    return this.#pending
  }

  /**
   * Sign in to the given account and forget the stored credentials. The new ones
   * are stored once they turn out to be correct.
   *
   * @param credentials Librus login and password
   * @returns Cookies of the session
   */
  authorizeAs(credentials: Credentials): Promise<Cookie[]> {
    this.#credentials = undefined

    const attempt = this.start(credentials)

    attempt.then(() => {
      if (this.#current === attempt) {
        this.#credentials = credentials
      }
    }, () => {})

    return attempt
  }

  /**
   * Make a request once the session is ready. When the session turns out to have
   * expired, sign in again and repeat the request.
   *
   * @param send Makes the request, may be called twice
   * @returns Response
   */
  async request<T>(send: (caller: AxiosInstance) => Promise<AxiosResponse<T>>): Promise<AxiosResponse<T>> {
    await this.ready()

    const session = this.#current
    const response = await send(this.client.caller)
    const { url } = response.config

    if (!isSessionExpired(response) || this.isDenied(url) || !await this.renew(session)) {
      return response
    }

    const repeated = await send(this.client.caller)

    if (isSessionExpired(repeated)) {
      this.#denied.set(url, Date.now())
    }

    return repeated
  }

  /**
   * Tell whether signing in again has recently not helped with a URL.
   *
   * @param url Requested URL
   * @returns Whether to accept the lack of access
   */
  private isDenied(url: string | undefined): boolean {
    return Date.now() - (this.#denied.get(url) ?? -Infinity) < DENIAL_TIME
  }

  /** Wait for a pending authorization, or start one when credentials are known. */
  private async ready(): Promise<void> {
    if (this.#current) {
      await this.#current
    }
    else if (this.#credentials) {
      await this.signInForRequest()
    }
  }

  /**
   * Replace an expired session, unless a parallel request has already done it.
   *
   * @param expired Authorization which started the expired session
   * @returns Whether there is a new session, `false` when credentials are unknown
   */
  private async renew(expired: Promise<Cookie[]> | undefined): Promise<boolean> {
    if (this.#current && this.#current !== expired) {
      await this.#current

      return true
    }

    if (!this.#credentials) {
      return false
    }

    await this.signInForRequest()

    return true
  }

  /** Sign in on behalf of a request, unless the password is known to be wrong. */
  private async signInForRequest(): Promise<void> {
    if (this.#rejection) {
      throw this.#rejection
    }

    await this.authorize()
  }

  /**
   * Sign in and remember the attempt until it fails.
   *
   * @param credentials Librus login and password
   * @returns Cookies of the session
   */
  private start(credentials: Credentials): Promise<Cookie[]> {
    const attempt = new AuthorizationFlow(this.client.caller)
      .signIn(credentials)
      .then(() => this.client.cookie.getCookies(page_url))

    this.#current = attempt
    this.#rejection = undefined

    attempt.catch(() => {
      // Let the next request try again.
      if (this.#current === attempt) {
        this.#current = undefined
      }
    })

    return attempt
  }
}

/**
 * Tell whether Librus has rejected the login or password.
 *
 * @param error Reason of a failed authorization
 * @returns Whether trying again makes no sense
 */
function isWrongPassword(error: unknown): boolean {
  return isAxiosError(error)
    && JSON.stringify(error.response?.data ?? '').includes('Nieprawidłowy login')
}

/** Part of the Librus client needed to sign in */
export interface SessionClient {
  caller: AxiosInstance
  readonly cookie: CookieJar
}
