import type { AxiosInstance, AxiosResponse, InternalAxiosRequestConfig } from 'axios'
import type { CookieJar } from 'tough-cookie'
import axios from 'axios'
import { Cookie } from 'tough-cookie'

/**
 * Sends cookies from a jar and stores the received ones, also on every hop of a
 * redirect chain.
 */
export class CookieInterceptor {
  /**
   * State of requests from before they were changed here.
   *
   * Consumers may repeat a request with the config of a failed one. It has to get
   * current cookies then, so the changes are reverted when a request ends.
   */
  private readonly originals = new WeakMap<InternalAxiosRequestConfig, OriginalConfig>()

  /**
   * @param caller HTTP client
   * @param jar    Cookie jar
   */
  constructor(
    private readonly caller: AxiosInstance,
    private readonly jar: CookieJar,
  ) {}

  /** Start handling cookies of all requests made with the client. */
  install(): void {
    this.caller.interceptors.request.use(config => this.prepare(config))
    this.caller.interceptors.response.use(
      response => this.handleResponse(response),
      (error: unknown) => this.handleError(error),
    )
  }

  /**
   * Add cookies to a request.
   *
   * @param config Request
   * @returns The same request
   */
  private prepare(config: InternalAxiosRequestConfig): InternalAxiosRequestConfig {
    const url = this.caller.getUri(config)
    const explicit = config.headers.get('Cookie')
    const passed = typeof explicit === 'string'
      ? explicit
      : ''
    const header = this.createHeader(url, passed)

    this.originals.set(config, { passed, beforeRedirect: config.beforeRedirect })

    if (header) {
      config.headers.set('Cookie', header)
    }

    config.beforeRedirect = this.createRedirectHook(url, passed, config.beforeRedirect)

    return config
  }

  /**
   * Create a hook which moves cookies along a redirect chain.
   *
   * @param startUrl URL of the first request
   * @param passed   Cookies passed explicitly with the request
   * @param next     Hook of the consumer
   * @returns Hook for axios
   */
  private createRedirectHook(startUrl: string, passed: string, next: RedirectHook | undefined): RedirectHook {
    let url = startUrl

    return (options, response, request) => {
      this.store(url, response.headers['set-cookie'])
      url = String(options.href)

      const headers = options.headers as Record<string, string>
      const cookieNames = Object.keys(headers).filter(name => name.toLowerCase() === 'cookie')

      cookieNames.forEach(name => delete headers[name])

      // The header is already gone when the redirect leads to another host.
      const isSameHost = cookieNames.length > 0
      const header = this.createHeader(url, isSameHost ? passed : '')

      if (header) {
        headers.Cookie = header
      }

      next?.(options, response, request)
    }
  }

  /**
   * Finish a successful request.
   *
   * @param response Response
   * @returns The same response
   */
  private handleResponse(response: AxiosResponse): AxiosResponse {
    this.storeFrom(response)
    this.restore(response.config)

    return response
  }

  /**
   * Finish a failed request.
   *
   * @param error Reason of the failure
   * @returns Promise rejected with the same error
   */
  private handleError(error: unknown): Promise<never> {
    if (axios.isAxiosError(error)) {
      if (error.response) {
        this.storeFrom(error.response)
      }

      this.restore(error.config)
    }

    return Promise.reject(error)
  }

  /**
   * Revert changes made to a request.
   *
   * @param config Request
   */
  private restore(config: InternalAxiosRequestConfig | undefined): void {
    const original = config && this.originals.get(config)

    if (!original) {
      return
    }

    config.beforeRedirect = original.beforeRedirect

    if (original.passed) {
      config.headers.set('Cookie', original.passed)
    }
    else {
      config.headers.delete('Cookie')
    }
  }

  /**
   * Combine cookies from the jar with explicitly passed ones, which take precedence.
   *
   * @param url    Request URL
   * @param passed Value of an explicit Cookie header
   * @returns Value of the Cookie header, may be empty
   */
  private createHeader(url: string, passed: string): string {
    const passedCookies = passed
      .split(';')
      .map(part => Cookie.parse(part.trim()))
      .filter(cookie => cookie !== undefined)

    const cookies = new Map(
      [
        ...this.jar.getCookiesSync(url),
        ...passedCookies,
      ].map(cookie => [cookie.key, cookie]),
    )

    return [
      ...cookies.values(),
    ].map(cookie => cookie.cookieString()).join('; ')
  }

  /**
   * Store cookies of the last response in a redirect chain.
   *
   * @param response Response
   */
  private storeFrom(response: AxiosResponse): void {
    // Set only by requests which are allowed to follow redirects.
    const { responseUrl } = (response.request as NodeRequest).res ?? {}

    this.store(responseUrl ?? this.caller.getUri(response.config), response.headers['set-cookie'])
  }

  /**
   * Store cookies, ignoring invalid ones.
   *
   * @param url     URL which has set the cookies
   * @param cookies Value of the Set-Cookie header
   */
  private store(url: string, cookies: string | string[] = []): void {
    for (const cookie of [cookies].flat()) {
      this.jar.setCookieSync(cookie, url, { ignoreError: true })
    }
  }
}

interface OriginalConfig {
  passed: string
  beforeRedirect: RedirectHook | undefined
}

interface NodeRequest {
  res?: { responseUrl?: string }
}

type RedirectHook = NonNullable<InternalAxiosRequestConfig['beforeRedirect']>
