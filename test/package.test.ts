import { execFileSync } from 'node:child_process'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { Librus } from './setup.ts'

const root = fileURLToPath(new URL('..', import.meta.url))

// The package can import itself by name, going through its `exports`.
function run(code: string) {
  return execFileSync(process.execPath, ['--input-type=module', '-e', code], { cwd: root, encoding: 'utf8', stdio: 'pipe' })
}

// Starting processes takes a while on a busy machine.
describe('package', { timeout: 30_000 }, () => {
  it('exports the same class by default and by name', () => {
    const code = 'import Default, { Librus } from "librus-api"; process.stdout.write(typeof new Default().inbox.getFile + (Default === Librus))'

    expect(run(code)).toBe('functiontrue')
  })

  it('does not expose internal files', () => {
    expect(() => run('import "librus-api/lib/http/client.js"')).toThrow('ERR_PACKAGE_PATH_NOT_EXPORTED')
  })

  it.each([
    'withCredentials',
    'arrayMapper',
    'mapTableValues',
    'tableValues',
    '_loadDocument',
  ])('has a static method %s', (name) => {
    expect(Librus).toHaveProperty(name, expect.any(Function))
  })
})
