import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { routeLibrusTo } from './fake-librus/network.ts'
import { credentials, FakeLibrus } from './fake-librus/server.ts'
import { Librus } from './setup.ts'

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
const readme = read('README.md')
const skill = read('skills/librus-api/SKILL.md')

/** Calls followed by a block with their output */
const examples = [
  ...readme.matchAll(/```js\nawait (client\..+)\n```\n\n```json5\n([\s\S]+?)\n```/g),
]
  .map(([, call = '', output = '']) => ({ call, output }))

/** Cut the actual result down to what the shortened example shows. */
function pickDocumented(actual: unknown, documented: unknown): unknown {
  if (typeof actual === 'string') {
    return actual.replaceAll('\u00A0', ' ')
  }

  if (!actual || !documented || typeof actual !== 'object' || typeof documented !== 'object') {
    return actual
  }

  if (Array.isArray(actual)) {
    return actual.slice(0, (documented as unknown[]).length).map((item, index) => pickDocumented(item, (documented as unknown[])[index]))
  }

  return Object.fromEntries(Object.entries(documented).map(([key, value]) =>
    [
      key,
      pickDocumented((actual as Record<string, unknown>)[key], value),
    ]))
}

describe('documentation', () => {
  let fake: FakeLibrus
  let restoreNetwork: () => void

  beforeAll(async () => {
    fake = await new FakeLibrus().start()
    restoreNetwork = routeLibrusTo(fake.port)
  })
  afterAll(async () => {
    restoreNetwork()
    await fake.stop()
  })

  it.each(examples)('shows the real output of $call', async ({ call, output }) => {
    const client = Librus.withCredentials(credentials.login, credentials.pass)
    // Recreated here, because objects from another context have other prototypes.
    const documented = structuredClone(runInNewContext(`(${output})`)) as unknown
    const actual = await (runInNewContext(call, { client }) as Promise<unknown>)

    expect(pickDocumented(actual, documented)).toEqual(documented)
  })

  it('covers every method', () => {
    const client = new Librus()
    const methods = ([
      'info',
      'calendar',
      'inbox',
      'absence',
      'homework',
    ] as const).flatMap(module =>
      Object.getOwnPropertyNames(Object.getPrototypeOf(client[module]))
        .filter(name => /^(?:get|list|send|remove)/.test(name))
        .map(name => `${module}.${name}(`))

    expect(methods).toHaveLength(22)
    expect(methods.filter(method => !readme.includes(method))).toEqual([])
    expect(methods.filter(method => !skill.includes(method))).toEqual([])
    // All methods except getPointGrade, getPointGrades and getFile have an example, getEvent has two.
    expect(examples).toHaveLength(20)
  })
})
