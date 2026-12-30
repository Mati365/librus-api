import type { AxiosInstance } from 'axios'
import type { CookieJar } from 'tough-cookie'
import axios from 'axios'
import { numberOption } from '../utils/numbers.js'
import { CookieInterceptor } from './cookies.js'

const MEBIBYTE = 1024 * 1024

const BROWSER_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Referer': 'https://portal.librus.pl/rodzina/synergia/loguj',
}

/**
 * Create an HTTP client which looks like a browser and keeps cookies in a jar.
 *
 * @param jar            Cookie jar
 * @param requestTimeout Timeout in milliseconds, invalid values mean the default
 * @returns HTTP client
 */
export function createHttpClient(jar: CookieJar, requestTimeout: unknown): AxiosInstance {
  const caller = axios.create({
    timeout: numberOption(requestTimeout, { fallback: 30_000, max: 120_000 }),
    maxContentLength: 10 * MEBIBYTE,
    maxBodyLength: MEBIBYTE,
    headers: BROWSER_HEADERS,
  })

  new CookieInterceptor(caller, jar).install()

  return caller
}
