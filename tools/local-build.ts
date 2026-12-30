import { once } from 'node:events'
import { spawn, type ChildProcess } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { setTimeout as sleep } from 'node:timers/promises'
import assert from 'node:assert/strict'
import { mongo } from './mongo'
import { connect } from '../apps/api/src/db'
import { fixture } from './community-fixture'
import mongoose from 'mongoose'
import { chromium } from '@playwright/test'
import { mkdirSync } from 'node:fs'
if (process.env.NODE_ENV === 'production') throw Error('Chỉ dùng cục bộ')
delete process.env.REDIS_URL
mkdirSync('.local', { recursive: true })
const db = await mongo()
const uri = db.getUri('fox_test_release'),
  url = 'http://127.0.0.1:4319'
let child: ChildProcess | undefined
async function up() {
  child = spawn(process.execPath, ['dist/api.mjs'], {
    windowsHide: true,
    env: {
      ...process.env,
      API_PORT: '4319',
      MONGO_URI: '',
      MONGODB_URI: uri,
      MONGODB_DATABASE: 'fox_test_release',
      MONGODB_USERNAME: '',
      MONGODB_PASSWORD: '',
      NODE_ENV: 'test',
    },
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  await Promise.race([
    once(child.stdout!, 'data'),
    once(child, 'exit').then(() => {
      throw Error('API dừng trước khi mở')
    }),
  ])
  for (const path of [
    '/api/health',
    '/',
    '/icon-512.png',
    '/manifest.webmanifest',
    '/sw.js',
    '/images/z13.webp',
    '/audio/midnight.mp3',
  ])
    assert.equal((await fetch(url + path)).status, 200, path)
}
async function down() {
  if (child && child.exitCode === null && child.signalCode === null) {
    const exit = once(child, 'exit')
    child.kill()
    await exit
  }
}
try {
  await connect(uri)
  const [test] = await fixture(Date.now())
  if (process.argv.includes('--play')) console.log('Dùng tài khoản mới để kiểm tra bản dựng.')
  const headers = {
    Cookie: test.cookie,
    'Content-Type': 'application/json',
    'X-Fox': '1',
    'Idempotency-Key': randomUUID(),
  }
  const buy = () =>
    fetch(url + '/api/town/spring', {
      method: 'POST',
      headers,
      body: JSON.stringify({ op: 'buy', kind: 'item', item: 3 }),
    })
  await up()
  assert.equal((await buy()).status, 200)
  const wallet = async () => (await (await fetch(url + '/api/state', { headers })).json()).player.coins
  const coins = await wallet()
  assert.ok(coins < test.p.coins)
  await down()
  await up()
  assert.equal((await buy()).status, 200)
  assert.equal(await wallet(), coins)
  console.log('Bản đóng gói · khởi động lại và gửi lại giao dịch thành công')
  if (process.argv.includes('--lighthouse')) {
    const lh = spawn(
      process.execPath,
      [
        'node_modules/lighthouse/cli/index.js',
        url,
        '--quiet',
        '--chrome-flags=--headless --disable-gpu',
        '--output=json',
        '--output-path=.local/lighthouse.json',
        '--only-categories=performance,accessibility,best-practices',
        '--no-enable-error-reporting',
      ],
      {
        env: { ...process.env, CHROME_PATH: chromium.executablePath() },
        stdio: 'inherit',
        windowsHide: true,
      },
    )
    assert.equal((await once(lh, 'exit'))[0], 0)
  }
  if (process.argv.includes('--play')) {
    console.log('Mở ' + url + ' · dữ liệu tạm. Đóng bằng Ctrl+C.')
    await Promise.race([
      once(process, 'SIGINT'),
      once(child!, 'exit'),
      sleep(3600000, undefined, { ref: false }),
    ])
  }
} finally {
  await down()
  await mongoose.disconnect()
  await db.stop()
}
