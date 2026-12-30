export interface Credentials {
  login: string
  pass: string
}

export interface LibrusOptions {
  /** Timeout of a single HTTP request in milliseconds, at most 120000. Default: 30000 */
  requestTimeout?: number
  /** How many times to check whether an attachment is ready, at most 100. Default: 10 */
  filePollAttempts?: number
  /** Pause between these checks in milliseconds, at most 60000. Default: 500 */
  filePollDelay?: number
  /** Account to sign in to on the first call, unless `authorize` is called earlier. */
  credentials?: Credentials
}
