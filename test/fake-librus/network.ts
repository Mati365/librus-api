import type { Buffer } from 'node:buffer'
import https from 'node:https'
import net from 'node:net'

/**
 * Plays the role of DNS and TLS for tests: every HTTPS connection to a
 * `librus.pl` host ends up at the local fake server, and any other destination
 * fails. Library code is untouched, so it still builds real https:// URLs.
 *
 * @returns Function restoring the real network
 */
export function routeLibrusTo(port: number): () => void {
  const prototype = https.Agent.prototype as unknown as { createConnection: CreateConnection }
  const original = prototype.createConnection

  prototype.createConnection = (options) => {
    const host = options.host ?? ''

    if (host !== 'librus.pl' && !host.endsWith('.librus.pl')) {
      throw new Error(`Test tried to reach the real network: ${host}`)
    }

    return net.connect({ host: '127.0.0.1', port })
  }

  // Do not reuse connections to a server of another test.
  https.globalAgent.destroy()

  return () => {
    prototype.createConnection = original
    https.globalAgent.destroy()
  }
}

/** Parse a request body into plain `[name, value]` fields, whatever its encoding. */
export async function parseFields(body: Buffer, contentType: string): Promise<[string, string][]> {
  if (contentType.includes('application/json')) {
    return Object.entries(JSON.parse(body.toString()) as Record<string, unknown>).map(([key, value]) => [
      key,
      String(value),
    ])
  }

  if (!/multipart\/form-data|x-www-form-urlencoded/.test(contentType)) {
    return []
  }

  const form = await new Response(new Uint8Array(body), {
    headers: { 'content-type': contentType },
  }).formData()

  return [
    ...form.entries(),
  ].map(([key, value]) => [
    key,
    String(value),
  ])
}

type CreateConnection = (options: { host?: string | null, servername?: string }) => net.Socket
