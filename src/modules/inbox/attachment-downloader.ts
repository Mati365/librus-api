import type { AxiosInstance, AxiosRequestConfig } from 'axios'
import type { Readable } from 'node:stream'
import type { LibrusOptions } from '../../types/index.js'
import { setTimeout as sleep } from 'node:timers/promises'
import { createForm } from '../../utils/form.js'
import { numberOption } from '../../utils/numbers.js'
import { safeLibrusUrl } from '../../utils/urls.js'

const CHECK_KEY_URL = 'https://sandbox.librus.pl/index.php?action=CSCheckKey'

const STREAM_CONFIG: AxiosRequestConfig = {
  responseType: 'stream',
  maxRedirects: 0,
  validateStatus: status => status >= 200 && status < 300,
}

/** Downloads message attachments, which Librus serves from a separate host. */
export class AttachmentDownloader {
  /**
   * @param caller  HTTP client
   * @param options Options of the Librus client
   */
  constructor(
    private readonly caller: AxiosInstance,
    private readonly options: LibrusOptions,
  ) {}

  /**
   * Download an attachment.
   *
   * @param url URL checked with `safeLibrusUrl`
   * @returns Stream with the content
   */
  async download(url: string): Promise<Readable> {
    const redirect = await this.findFile(url)

    // For some reason files may be served in two totally different ways...
    if (redirect.includes('GetFile')) {
      return this.openStream(redirect.replace(/\/?$/, '/get'))
    }

    await this.waitUntilReady(redirect)

    return this.openStream(redirect.replace('CSTryToDownload', 'CSDownload'))
  }

  /**
   * Ask where the attachment is.
   *
   * @param url URL of the attachment in Synergia
   * @returns URL on the file server
   */
  private async findFile(url: string): Promise<string> {
    const response = await this.caller.get(url, {
      maxRedirects: 0,
      validateStatus: null,
    })

    const location = response.headers.location as string | undefined

    if (!location) {
      throw new Error('Attachment response did not contain a redirect location.')
    }

    return safeLibrusUrl(location, url)
  }

  /**
   * Poll the file server until the file can be downloaded.
   *
   * @param url URL with the key of the file
   */
  private async waitUntilReady(url: string): Promise<void> {
    const key = new URL(url).searchParams.get('singleUseKey')

    if (!key) {
      throw new Error('Attachment redirect did not contain a single-use key.')
    }

    const attempts = Math.floor(numberOption(this.options.filePollAttempts, { fallback: 10, max: 100 }))
    const delay = numberOption(this.options.filePollDelay, { fallback: 500, max: 60_000, zero: true })

    for (let attempt = 1; attempt <= attempts; attempt += 1) {
      if (await this.isReady(key)) {
        return
      }

      if (attempt < attempts) {
        await sleep(delay)
      }
    }

    throw new Error(`Attachment was not ready after ${attempts} attempts.`)
  }

  /**
   * Check once whether the file can be downloaded.
   *
   * @param singleUseKey Key of the file
   * @returns Whether it is ready
   */
  private async isReady(singleUseKey: string): Promise<boolean> {
    const { data } = await this.caller.post<FileStatus | string | null>(
      CHECK_KEY_URL,
      createForm({ singleUseKey }),
    )

    return typeof data === 'string'
      ? data.includes('ready')
      : data?.status === 'ready'
  }

  /**
   * Start downloading a file.
   *
   * @param url URL of the file
   * @returns Stream with the content
   */
  private async openStream(url: string): Promise<Readable> {
    const { data } = await this.caller.get<Readable>(url, STREAM_CONFIG)

    return data
  }
}

interface FileStatus {
  status?: string
}
