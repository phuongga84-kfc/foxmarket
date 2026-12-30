import { test, expect } from '@playwright/test'
import { writeFileSync } from 'node:fs'
test('Du xuân · trang trí, kỷ vật, kết nối lại và cache riêng tư', async ({ page, context }) => {
  test.setTimeout(150000)
  writeFileSync('.local/test-time', '0')
  await page.setViewportSize({ width: 390, height: 844 })
  const r = await context.request.post('/api/auth/login', {
    headers: { 'X-Fox': '1' },
    data: { email: 'hoi06@example.test', password: 'Hoi-Thu-Local-03!' },
  })
  expect(r.ok()).toBeTruthy()
  const errs: string[] = []
  page.on('pageerror', (e) => errs.push(e.message))
  await page.goto('/')
  const btn = (name: string) => page.getByRole('button', { name, exact: true })
  await btn('Du xuân').click()
  await expect(page.getByText('Tết Đinh Mùi 2027')).toBeVisible()
  await btn('Trang trí').click()
  await btn('Đào phai').click()
  await btn('Ô 1').click()
  await btn('Lật').click()
  await btn('Lưu bố cục').click()
  await expect(page.getByText('Đã lưu diện mạo và bố cục.')).toBeVisible()
  await btn('Sưu tập').click()
  await btn('Nhận').first().click()
  await expect(page.getByText('12 con giáp · 1/12')).toBeVisible()
  await btn('Điều ước').click()
  await page.getByRole('textbox', { name: 'Điều ước' }).fill('Một năm an vui')
  await page.getByLabel('Riêng tư').check()
  await btn('Treo thẻ').click()
  await expect(page.getByText('Một năm an vui', { exact: true })).toBeVisible()
  await btn('Đóng').click()
  const m = await (await context.request.get('/manifest.webmanifest')).json()
  expect(m.display).toBe('standalone')
  for (const icon of m.icons) expect((await context.request.get(icon.src)).ok()).toBeTruthy()
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await page.reload()
  await btn('Du xuân').click()
  await btn('Trang trí').click()
  await expect(btn('Ô 1 · Đào phai')).toBeVisible()
  const before = (await (await context.request.get('/api/state')).json()).player.coins
  await context.setOffline(true)
  await expect(page.getByText('Mất kết nối · Thử đồng bộ')).toBeVisible()
  await btn('Quất cảnh').click()
  await context.setOffline(false)
  await expect(page.getByText('Mất kết nối · Thử đồng bộ')).not.toBeVisible()
  expect((await (await context.request.get('/api/state')).json()).player.coins).toBe(before)
  const paths = await page.evaluate(async () =>
    (
      await Promise.all(
        (await caches.keys()).map(async (key) =>
          (await (await caches.open(key)).keys()).map((r) => new URL(r.url).pathname),
        ),
      )
    ).flat(),
  )
  expect(paths).toContain('/index.html')
  expect(paths.some((p) => p.startsWith('/api') || p.startsWith('/socket.io'))).toBe(false)
  expect(errs).toEqual([])
})

test('Cập nhật PWA chỉ khi người chơi đồng ý', async ({ page, context }) => {
  await page.goto('/')
  await expect(page.getByText('Vào chợ')).toBeVisible()
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await page.reload()
  await expect(page.getByText('Vào chợ')).toBeVisible()
  const c = await context.newCDPSession(page)
  const { installabilityErrors } = await c.send('Page.getInstallabilityErrors')
  expect(installabilityErrors).toEqual([])
  await page.evaluate(() =>
    navigator.serviceWorker.register('/sw.js?test-revision=2', { scope: '/' }).then(() => true),
  )
  const update = page.getByRole('button', { name: 'Có bản mới · Cập nhật' })
  await expect(update).toBeVisible()
  page.once('dialog', (d) => d.dismiss())
  await update.click()
  expect(
    await page.evaluate(() => navigator.serviceWorker.controller?.scriptURL.endsWith('/sw.js')),
  ).toBe(true)
  page.once('dialog', (d) => d.accept())
  await Promise.all([page.waitForEvent('load'), update.click()])
  await expect(page.getByText('Vào chợ')).toBeVisible()
  expect(
    await page.evaluate(() => navigator.serviceWorker.controller?.scriptURL.endsWith('test-revision=2')),
  ).toBe(true)
})
