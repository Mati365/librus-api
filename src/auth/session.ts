import type { AxiosInstance } from 'axios'
import type { Cookie, CookieJar } from 'tough-cookie'
import type { Credentials } from '../types/index.js'
import { page_url } from '../config.js'
import { AuthorizationFlow } from './authorization-flow.js'

/** Decides when to sign in and makes requests wait for it. */
export class Session {
  // Private fields, so that logging the object does not reveal the password.
  #credentials: Credentials | undefined
  /** Last authorization, unless it has failed */
  #current: Promise<Cookie[]> | undefined
  /** Unfinished authorization with the stored credentials */
  #pending: Promise<Cookie[]> | undefined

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

    this.#pending ??= this.start(this.#credentials).finally(() => {
      this.#pending = undefined
    })

    return this.#pending
  }

  /**
   * Sign in to the given account and forget the stored credentials.
   *
   * @param credentials Librus login and password
   * @returns Cookies of the session
   */
  authorizeAs(credentials: Credentials): Promise<Cookie[]> {
    this.#credentials = undefined

    return this.start(credentials)
  }

  /** Wait for a pending authorization, or start one when credentials are known. */
  async ready(): Promise<void> {
    if (this.#current) {
      await this.#current
    }
    else if (this.#credentials) {
      await this.authorize()
    }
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

    attempt.catch(() => {
      // Let the next request try again.
      if (this.#current === attempt) {
        this.#current = undefined
      }
    })

    return attempt
  }
}

/** Part of the Librus client needed to sign in */
export interface SessionClient {
  caller: AxiosInstance
  readonly cookie: CookieJar
}
