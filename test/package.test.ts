import { execFileSync } from 'node:child_process'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { Librus } from './setup.ts'

const root = fileURLToPath(new URL('..', import.meta.url))

// The package can import itself by name, going through its `exports`.
function run(code: string, type: 'commonjs' | 'module') {
  return execFileSync(process.execPath, [`--input-type=${type}`, '-e', code], { cwd: root, encoding: 'utf8', stdio: 'pipe' })
}

// Starting processes takes a while on a busy machine.
describe('package', { timeout: 30_000 }, () => {
  it('is a class available through import and require', () => {
    const use = 'process.stdout.write(typeof new Librus().inbox.getFile)'

    expect(run(`import Librus from "librus-api"; ${use}`, 'module')).toBe('function')
    expect(run(`const Librus = require("librus-api"); ${use}`, 'commonjs')).toBe('function')
  })

  it('does not expose internal files', () => {
    expect(() => run('import "librus-api/lib/http/client.js"', 'module')).toThrow('ERR_PACKAGE_PATH_NOT_EXPORTED')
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
