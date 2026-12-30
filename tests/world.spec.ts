import { test, expect } from '@playwright/test'
import { writeFileSync } from 'node:fs'
import { trades, type State } from '../packages/shared'
for (let k = 0; k < 8; k++)
  test('Phiên chợ · ' + trades[k], async ({ browser }) => {
    const mobile = k !== 0 && k !== 5
    const page = await browser.newPage({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1366, height: 768 },
      isMobile: mobile,
      hasTouch: mobile,
    })
    const failures: string[] = []
    page.on('pageerror', (e) => failures.push(e.message))
    let state: State | undefined
    page.on('response', async (r) => {
      if (r.ok() && r.url().includes('/api/game/')) state = await r.json()
    })
    async function snap(name: string) {
      await page.waitForTimeout(600)
      await page.screenshot({ path: 'docs/screens/' + name + '.png', animations: 'disabled' })
    }
    async function click(name: string | RegExp) {
      const btn = page.getByRole('button', { name, exact: typeof name === 'string' }).first()
      if (mobile) await btn.tap()
      else await btn.click()
    }
    writeFileSync('.local/test-time', '0')
    await page.goto('/')
    await expect(page.getByText('Vào chợ')).toBeVisible()
    if (k < 2) await snap(k ? '02-mobile' : '01-login')
    await click('Đăng ký')
    await page.getByLabel('Email', { exact: true }).fill('e2e' + k + '@example.test')
    await page.getByLabel('Mật khẩu', { exact: true }).fill('SpringTest!99')
    await click('Tạo tài khoản')
    await page.getByPlaceholder('Tên nhân vật của bạn').fill('An Nhiên')
    await click('Tiếp theo')
    await click(new RegExp(trades[k]))
    await click('Nhận sạp hàng')
    await expect(page.getByText('Chợ nguyên liệu')).toBeVisible()
    await page.waitForTimeout(3100)
    if (k < 2) await snap(k ? '04-map-mobile' : '03-map')
    await click('Chợ nguyên liệu')
    await expect(page.getByRole('dialog')).toBeVisible()
    if (k === 1) await snap('05-market')
    const body = page.locator('.sheet-body')
    if (k < 3) expect(await body.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true)
    expect(await body.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true)
    const last = page.getByRole('button', { name: /^Mua / }).last()
    await last.scrollIntoViewIfNeeded()
    await expect(last).toBeInViewport()
    await click(/^Mua /)
    await click('Nghiên cứu')
    await click('Thử nghiệm')
    for (let attempt = 0; attempt < 3; attempt++) {
      if (attempt) await click('Chơi lại')
      await click('Bắt đầu chơi')
      for (let index = 0; index < 4; index++) {
        await expect.poll(() => state?.player.game?.index).toBe(index)
        const g = state!.player.game!,
          step = g.step
        const canvas = page.locator('canvas[data-step="' + index + '"][data-loaded="yes"]')
        await expect(canvas).toHaveCount(1)
        await expect(page.getByRole('group', { name: step.title, exact: true })).toBeVisible()
        await page.waitForTimeout(500)
        if (!index) await snap('06-game-' + k)
        const b = (await canvas.boundingBox())!
        const press = async (x: number, y: number) => {
          const px = b.x + (x * b.width) / 480,
            py = b.y + (y * b.height) / 300
          if (mobile) await page.touchscreen.tap(px, py)
          else await page.mouse.click(px, py)
        }
        const done = page.waitForResponse((r) => r.url().endsWith('/game/move'), { timeout: 12000 })
        if (step.options.length) await press(90 + 150 * step.target, 215)
        else if (step.type === 'stir') {
          const angle = (Math.PI * step.target) / 50
          await press(240 + 94 * Math.cos(angle), 135 + 94 * Math.sin(angle))
        } else if (step.type === 'sew' || step.type === 'cut') await press(40 + 4 * step.target, 184)
        else if (step.type === 'pour' || step.type === 'mold') await press(331, 233 - step.target * 2)
        else if (step.type === 'time') {
          const dt = (Date.now() - step.since) % step.period,
            goal = (step.period * (1 + step.target / 100)) / 2 - 40
          await page.waitForTimeout((goal - dt + step.period) % step.period)
          await press(230, 185)
        } else {
          await press(40 + 4 * step.target, 184)
          await press(363, 250)
        }
        expect((await done).status()).toBe(200)
      }
      await expect.poll(() => state?.player.result?.score).toBeDefined()
      if (state?.player.result?.win) break
    }
    await click('Đến xưởng sản xuất')
    await click(/Sản xuất ·/)
    await expect(page.getByText('Nhận hàng')).toBeVisible()
    await page.reload()
    await click('Xưởng sản xuất')
    await click('Nhận hàng')
    await click('Xem đơn hàng')
    await click('Nhận đơn')
    if (!k) await snap('07-orders')
    await click('Giao hàng')
    await expect(page.getByText(/Giao thành công/)).toBeVisible()
    await click('Đóng')
    await click(/Nhận thưởng hướng dẫn/)
    await expect(page.getByText(/Nhận thưởng hướng dẫn/)).toHaveCount(0)
    await click('Sạp của tôi')
    await click(/Nâng cấp/)
    await expect(page.getByText('Gian hàng Tết của An Nhiên')).toBeVisible()
    if (k === 1 || k === 5) {
      await click('Đóng')
      await click('Xưởng sản xuất')
      await click(/Sản xuất ·/)
      await click('Nhận hàng')
      await click('Xem đơn hàng')
      await click('Nhận đơn')
      await click('Giao hàng')
      await expect(page.getByText(/Giao thành công/)).toBeVisible()
      await click('Đóng')
      await click('Kỹ năng')
      await snap('09-skills-' + k)
      await click(/Học · 1 điểm/)
      await expect(page.getByText(/Đã học/)).toBeVisible()
      await click('Đóng')
      await click('Nhân viên')
      await snap('10-board-' + k)
      await page.getByRole('button', { name: /^Tuyển 610/ }).click()
      await expect(page.getByRole('button', { name: 'Phân công' })).toBeVisible()
      await snap('11-employee-' + k)
      await click('Phân công')
      await expect(page.getByRole('button', { name: 'Tạm dừng' })).toBeVisible()
      await click('Tạm dừng')
      await click('Tiếp tục')
      await click('Thiết bị')
      await snap('12-equipment-' + k)
      await click('Đóng')
      await page.locator('.almanac button').first().click()
      await snap('13-market-' + k)
      expect(
        await page.locator('.sheet-body').evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      ).toBe(true)
    }
    if (k === 2) {
      await click('Đóng')
      await click('Ngoại tuyến')
      await page.getByLabel('Tự động bán').check()
      await page.getByLabel('Tự sản xuất').check()
      await page.getByLabel('Làm', { exact: true }).check()
      await page.getByLabel('Bán', { exact: true }).check()
      await click('Lưu cài đặt')
      await expect(page.getByRole('dialog')).toHaveCount(0)
      await page.clock.setFixedTime(new Date('2035-02-01'))
      await page.reload()
      await expect(page.getByText('Sạp của tôi')).toBeVisible()
      await expect(page.getByText('Nhận thành quả')).toHaveCount(0)
      writeFileSync('.local/test-time', String(86400000))
      await page.reload()
      await expect(page.getByText(/Được tính 4 giờ/)).toBeVisible()
      await snap('08-offline')
      await click('Nhận thành quả')
      await expect(page.getByRole('dialog')).toHaveCount(0)
      await page.reload()
      await expect(page.getByText('Sạp của tôi')).toBeVisible()
      await expect(page.getByText('Nhận thành quả')).toHaveCount(0)
    }
    expect(failures).toEqual([])
    await page.close()
  })
