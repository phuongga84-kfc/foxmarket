import { chromium, firefox, webkit } from '@playwright/test'
import { AxeBuilder } from '@axe-core/playwright'
import { server } from '../apps/api/src/server'
import { firstSpring } from '../packages/game-config/spring'
import { connect } from '../apps/api/src/db'
import mongoose from 'mongoose'
import { mongo } from './mongo'
import { fixture } from './community-fixture'
import { once } from 'node:events'
import { writeFileSync } from 'node:fs'
if (process.env.NODE_ENV === 'production') throw Error('Chỉ chạy local.')
delete process.env.REDIS_URL
const db = await mongo(),
  baseURL = 'http://127.0.0.1:4285',
  time = firstSpring.midnight + 5000
await connect(db.getUri('fox_test_display'))
const users = await fixture(time)
const http = server(() => time).listen(4285, '127.0.0.1')
await once(http, 'listening')
const report: unknown[] = []
try {
  for (const name of process.argv.length > 2
    ? process.argv.slice(2)
    : ['chromium', 'msedge', 'firefox', 'webkit']) {
    const engine = name === 'firefox' ? firefox : name === 'webkit' ? webkit : chromium
    const browser = await engine
      .launch({ channel: ['msedge', 'chrome'].includes(name) ? name : undefined, headless: true })
      .catch(() => null)
    if (!browser) {
      console.log('Không mở được', name)
      continue
    }
    try {
      for (const w of name === 'chromium' ? [390, 1280, 360, 375, 430, 768, 1024, 1920] : [390, 1280]) {
        const h = w >= 1800 ? 1080 : w === 1024 ? 768 : w >= 740 ? 900 : Math.round(2.1 * w)
        const ctx = await browser.newContext({
          baseURL,
          viewport: { width: w, height: h },
          hasTouch: w < 900,
          isMobile: engine !== firefox && w < 740,
          locale: 'vi-VN',
        })
        await ctx.addCookies([{ url: baseURL, name: 'sid', value: users[2].sid }])
        const page = await ctx.newPage()
        const errors: string[] = [],
          issues: unknown[] = []
        const metrics: Record<string, number> = {}
        page.on('pageerror', (e) => errors.push(e.message))
        page.on('console', (m) => {
          if (m.type() === 'error') errors.push(m.text().slice(0, 140))
        })
        page.setDefaultTimeout(35000)
        const btn = (n: string) => page.getByRole('button', { name: n, exact: true })
        async function capture(n: string) {
          await page.evaluate(() => document.fonts.ready.then(() => true))
          await page.waitForTimeout(460)
          const over = await page.evaluate(() =>
            [...document.querySelectorAll('.sheet-body,.world,.spring,.ribbons,.cells')]
              .filter((e) => e.scrollWidth > e.clientWidth + 2)
              .map((e) => e.className),
          )
          if (over.length) errors.push(n + ' tràn ngang ' + over.join(' '))
          if (name === 'chromium' && [390, 1280].includes(w)) {
            await page.screenshot({ path: 'docs/screens/04-' + n + '-' + w + '.png' })
            if (w === 390) {
              const axe = await new AxeBuilder({ page })
                .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
                .analyze()
              for (const v of axe.violations)
                issues.push([n, v.id, v.impact, v.nodes.length, v.nodes[0].target])
            }
          }
        }
        try {
          await page.goto('/')
          await btn('Du xuân').waitFor()
          await capture('cho')
          if (name === 'chromium' && [390, 1280].includes(w)) {
            const c = await ctx.newCDPSession(page)
            await c.send('HeapProfiler.collectGarbage')
            metrics.start = (await c.send('Runtime.getHeapUsage')).usedSize
            for (const quality of ['low', 'high']) {
              metrics[quality] = await page.evaluate(async (q) => {
                document.documentElement.dataset.quality = q
                document.documentElement.classList.toggle('quiet', q === 'low')
                const start = performance.now()
                let frames = 0
                return new Promise<number>((resolve) => {
                  void (async () => {
                    while (performance.now() - start < 2400) {
                      await new Promise((r) => requestAnimationFrame(r))
                      frames++
                    }
                    resolve(Math.round((10000 * frames) / (performance.now() - start)) / 10)
                  })()
                })
              }, quality)
            }
            await c.send('HeapProfiler.collectGarbage')
            metrics.after = (await c.send('Runtime.getHeapUsage')).usedSize
          }
          if (w < 740 && engine !== firefox) await btn('Du xuân').tap()
          else await btn('Du xuân').click()
          await btn('Trang trí').waitFor()
          await capture('giao-thua')
          for (const [label, n] of [
            ['Trang trí', 'sap'],
            ['Sưu tập', 'giap'],
            ['Điều ước', 'cay'],
          ]) {
            await btn(label).click()
            if (n === 'sap') {
              if (w === 1280) {
                await page.locator('.cells').evaluate((el) => el.scrollIntoView({ block: 'start' }))
                await btn('Đào phai').dragTo(btn('Ô 1'), { steps: 15 })
              } else {
                await btn('Đào phai').click()
                await btn('Ô 1').click()
              }
              await btn('Ô 1 · Đào phai').waitFor()
            }
            await capture(n)
          }
          if (w === 390) {
            await page.setViewportSize({ width: 844, height: 390 })
            await capture('ngang')
          }
        } catch (e) {
          errors.push(String(e).slice(0, 320))
          await page.screenshot({ path: '.local/' + name + w + '.png' }).catch(() => {})
        }
        const row = { name, version: browser.version(), w, errors, issues, metrics }
        report.push(row)
        if (
          errors.length ||
          issues.some((i) => Array.isArray(i) && ['critical', 'serious'].includes(i[2]))
        )
          process.exitCode = 1
        console.log(JSON.stringify(row))
        await ctx.close()
      }
    } finally {
      await browser.close()
    }
  }
} finally {
  writeFileSync('.local/verify-' + (process.argv[2] || 'all') + '.json', JSON.stringify(report))
  http.close()
  http.closeAllConnections()
  await mongoose.disconnect()
  await db.stop()
}
