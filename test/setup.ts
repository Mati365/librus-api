import type LibrusClass from '../lib/api.js'
import { createRequire } from 'node:module'
import { afterEach, beforeEach, describe } from 'vitest'
import { routeLibrusTo } from './fake-librus/network.ts'
import { credentials, FakeLibrus } from './fake-librus/server.ts'

const require = createRequire(import.meta.url)

/** What consumers get from npm: the compiled CommonJS build, not the sources. */
export const Librus = require('../lib/api.js') as LibrusConstructor

/** Attachment polling without the pauses. */
export const fastPolling = { filePollDelay: 0 }

/** Group tests which get their own fake Librus and a signed-in client. */
export function describeContract(name: string, defineTests: (context: Context) => void): void {
  describe(name, () => {
    const context = {} as Context
    let restoreNetwork: () => void

    beforeEach(async () => {
      context.fake = await new FakeLibrus().start()
      restoreNetwork = routeLibrusTo(context.fake.port)
      context.client = new Librus(undefined, fastPolling)
      await context.client.authorize(credentials.login, credentials.pass)
      context.fake.requests.length = 0
    })

    afterEach(async () => {
      restoreNetwork()
      await context.fake.stop()
    })

    defineTests(context)
  })
}

export type LibrusConstructor = typeof LibrusClass

export type Client = InstanceType<LibrusConstructor>

export interface Context {
  /** Client which has already signed in. */
  client: Client
  fake: FakeLibrus
}
