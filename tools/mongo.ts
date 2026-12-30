import { MongoMemoryReplSet } from 'mongodb-memory-server-core'
import { mkdirSync, existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { resolve } from 'node:path'
export async function mongo(persistent = false) {
  const path = resolve('.local/db')
  if (persistent) mkdirSync(path, { recursive: true })
  const cached = resolve(homedir(), '.cache/mongodb-binaries/mongod-x64-win32-7.0.14.exe')
  return MongoMemoryReplSet.create({
    binary: existsSync(cached) ? { systemBinary: cached, version: '7.0.14' } : { version: '8.0.12' },
    instanceOpts: persistent ? [{ port: 27419, dbPath: path }] : undefined,
    replSet: { count: 1, storageEngine: 'wiredTiger', ip: '127.0.0.1' },
  })
}
