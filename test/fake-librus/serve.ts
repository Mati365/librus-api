import process from 'node:process'
import { FakeLibrus } from './server.ts'

async function serve(): Promise<void> {
  const fake = await new FakeLibrus({ open: true }).start(Number(process.env.PORT ?? 4000))

  process.stdout.write(`Fake Librus: http://localhost:${fake.port}/uczen_index\n`)
}

void serve()
