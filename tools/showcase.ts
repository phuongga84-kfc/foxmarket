import { chromium, expect } from '@playwright/test'
import mongoose from 'mongoose'
import { once } from 'node:events'
import { mongo } from './mongo'
import { server } from '../apps/api/src/server'
import { Profile, connect } from '../apps/api/src/db'
import { act } from '../apps/api/src/game'
import { put, initial, arrive } from '../apps/api/src/economy'
import { activate } from '../apps/api/src/simulation'
import { award } from '../apps/api/src/world'
import { starter, type State } from '../packages/shared'
import { expanded as c, candidates } from '../packages/game-config/expansion'

// Run against an isolated, temporary replica set and an ephemeral loopback port.
const db = await mongo()
const now = Date.now()
const http = server(() => now)
const browser = await chromium.launch()
try {
  await connect(db.getUri('fox_showcase_test'))
  http.listen(0, '127.0.0.1')
  await once(http, 'listening')
  const addr = http.address()
  if (!addr || typeof addr === 'string') throw Error('Không có cổng local.')
  const url = 'http://127.0.0.1:' + addr.port
  const page = await browser.newPage({
    reducedMotion: 'reduce',
    viewport: { width: 1366, height: 845 },
    hasTouch: true,
  })
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  const auth = await page.request.post(url + '/api/auth/register', {
    headers: { 'X-Fox': '1' },
    data: { email: 'showcase@example.test', password: 'Fox-Minh-Hoa-123!' },
  })
  expect(auth.ok()).toBe(true)
  const userId = ((await (await page.request.get(url + '/api/state')).json()) as State).player.userId
  const t = now - 120000
  const p = initial(userId, t)
  p.level = 5
  p.name = 'An Nhiên'
  p.coins = 580000
  p.trade = 5
  p.quest = 10
  for (const [trade, id] of starter.entries()) {
    p.recipes[id] = { score: 95, found: true, made: 40 }
    award(p, trade, 2400)
    const r = c.recipes.find((r) => r.id === id)!
    for (const [itemId, n] of Object.entries(r.needs))
      put(p, { itemId, qty: n * 50, cost: 55, quality: 86 }, t, 24, 'Chợ')
    put(p, { itemId: id, qty: 8, cost: 110, quality: 80 }, t, 16, 'Xưởng')
  }
  p.settings = {
    sell: [{ id: 'green', price: 390, keep: 1 }],
    produce: ['green', 'mum', 'basket'],
    autoProductionEnabled: true,
    autoSellEnabled: true,
  }
  act(p, c, 'equip', { id: 'm53' }, t)
  for (const e of candidates(t)) {
    act(p, c, 'hire', { id: e.id }, t)
    act(
      p,
      c,
      'assign',
      {
        id: e.id,
        recipe: e.role === 3 ? 'mum' : e.role === 4 ? 'basket' : 'green',
        machine: e.role === 1 ? 'm53' : '',
        priority: 3,
        minutes: 60,
        offline: true,
        target: 40,
        limit: 100,
        minQuality: 0,
      },
      t,
    )
  }
  for (const id of ['study', 'speed', 'quality', 'saving', 'creative'])
    act(p, c, 'skill', { id, trade: 5 }, t)
  activate(p, t)
  for (let i = 1; i <= 8; i++) arrive(p, c, t + i * 15000)
  act(p, c, 'produce', { id: 'green', qty: 5, machine: 'm53' }, now)
  await Profile.replaceOne({ userId }, p)
  await page.goto(url)
  await page.getByText('Sạp của tôi').waitFor()
  for (const [width, height] of [
    [320, 640],
    [390, 844],
    [1366, 845],
  ]) {
    await page.setViewportSize({ width, height })
    for (const [label, shot] of [
      ['Sạp của tôi', 'shop'],
      ['Xưởng sản xuất', 'queue'],
      ['Kỹ năng', 'skill'],
      ['Nhân viên', 'staff'],
      ['Kho đồ', 'lots'],
      ['Thu chi', 'stats'],
      ['Ngoại tuyến', 'auto'],
      ['', 'chart'],
    ]) {
      const b = label
        ? page.getByRole('button', { name: label, exact: true })
        : page.locator('.almanac button').first()
      await b.first().click()
      await page.locator('.sheet-body').waitFor()
      const overflow = await page
        .locator('.sheet-body')
        .evaluate((el) => el.scrollWidth - el.clientWidth)
      if (overflow > 2) errors.push(width + ' ' + label + ' dư ' + overflow + 'px')
      if (width !== 320 || overflow > 2) {
        await page.waitForTimeout(520)
        await page.screenshot({
          path: 'docs/screens/late-' + shot + '-' + width + '.png',
          animations: 'disabled',
        })
      }
      await page.getByRole('button', { name: 'Đóng', exact: true }).click()
    }
  }
  console.log('24 màn quản lý', JSON.stringify(errors))
  expect(errors).toEqual([])
} finally {
  await browser.close()
  http.close()
  await mongoose.disconnect()
  await db.stop()
}
