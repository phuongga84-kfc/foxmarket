import { test, expect, type Page } from '@playwright/test'
import { writeFileSync } from 'node:fs'
test('Hai cửa hàng · ký gửi, đấu giá, giao đơn, hội và trò chuyện', async ({ browser }) => {
  test.setTimeout(270000)
  writeFileSync('.local/test-time', '0')
  const failures: string[] = []
  const visit = async (i: number, mobile: boolean) => {
    const ctx = await browser.newContext({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1366, height: 840 },
      isMobile: mobile,
      hasTouch: mobile,
    })
    const response = await ctx.request.post('/api/auth/login', {
      headers: { 'X-Fox': '1' },
      data: { email: 'hoi0' + i + '@example.test', password: 'Hoi-Thu-Local-03!' },
    })
    expect(response.ok()).toBeTruthy()
    const page = await ctx.newPage()
    page.on('pageerror', (e) => failures.push(e.message))
    await page.goto('/')
    await page.locator('.townpin').click()
    await expect(page.locator('.village')).toBeVisible()
    return page
  }
  const click = async (p: Page, name: string) =>
    p.getByRole('button', { name, exact: true }).first().click()
  const snap = async (p: Page, name: string) => {
    await p.waitForTimeout(500)
    expect(
      await p.locator('.sheet-body').evaluate((el) => el.scrollWidth - el.clientWidth),
    ).toBeLessThanOrEqual(2)
    await p.screenshot({ path: 'docs/screens/03-' + name + '.png', animations: 'disabled' })
  }
  const home = async (p: Page, tab: string) => {
    await click(p, 'Về phố hội')
    await click(p, tab)
  }
  const [a, b] = await Promise.all([visit(1, false), visit(2, true)])
  try {
    await snap(a, 'pho-hoi')
    await snap(b, 'di-dong')
    await click(b, 'Chợ phiên')
    await click(a, 'Chợ phiên')
    await a.locator('.ticket summary').first().click()
    await a.locator('input[name=qty]').first().fill('4')
    await click(a, 'Đăng bán')
    await expect(b.getByRole('button', { name: 'Mua', exact: true })).toBeVisible()
    await snap(b, 'cho-phien')
    await click(b, 'Mua')
    await expect(a.getByText(/Gạo nếp × 3/)).toBeVisible()
    await home(a, 'Đấu giá')
    await home(b, 'Đấu giá')
    await a.locator('.ticket summary').first().click()
    await a.locator('select[name=lot]').first().selectOption({ index: 1 })
    await click(a, 'Mở đấu giá')
    await click(b, 'Trả giá')
    await expect(b.getByText('Đang dẫn đầu')).toBeVisible()
    await snap(b, 'dau-gia')
    await home(a, 'Hợp đồng')
    await home(b, 'Hợp đồng')
    await a.locator('.ticket summary').first().click()
    await a.locator('select[name=item]').selectOption('rice')
    await click(a, 'Đặt hàng')
    await click(b, 'Nhận hợp đồng')
    await snap(b, 'hop-dong')
    await click(b, 'Giao hàng')
    await expect(b.getByText('Chưa có phiếu phù hợp.')).toBeVisible()
    await home(a, 'Thương hội')
    await home(b, 'Thương hội')
    await expect(a.getByText('Đồng Tâm', { exact: true })).toBeVisible()
    await snap(a, 'thuong-hoi')
    await click(a, 'Trò chuyện')
    await click(b, 'Trò chuyện')
    await a.getByLabel('Lời nhắn').fill('Chúc cả hội một mùa Tết sung túc 🌸')
    await click(a, 'Gửi')
    await expect(b.getByText(/Chúc cả hội/)).toBeVisible()
    await snap(b, 'tin-nhan')
    await home(b, 'Thương hiệu')
    await b.getByLabel('Thương hiệu', { exact: true }).fill('Lan mùa xuân')
    await click(b, 'Treo biển')
    await b.locator('.sheet-body').evaluate((el) => (el.scrollTop = 0))
    await snap(b, 'thuong-hieu')
    for (const name of ['Bách khoa', 'Hội xuân', 'Bảng vàng', 'Thông báo', 'Bạn chợ', 'Quà Tết']) {
      await home(b, name)
      await expect(b.locator('.townbar h3')).toHaveText(name)
      await expect(b.locator('.townpage').getByText(/Đang mở phố hội/)).toHaveCount(0)
      if (name === 'Bạn chợ') {
        const card = b.locator('.ticket h3').first()
        const first = await card.innerText()
        await click(b, 'Sau')
        await expect(card).not.toHaveText(first)
        await click(b, 'Trước')
        await expect(card).toHaveText(first)
      }
      await snap(
        b,
        ['bach-khoa', 'hoi-xuan', 'bang-vang', 'thong-bao', 'ban-cho', 'qua-tet'][
          ['Bách khoa', 'Hội xuân', 'Bảng vàng', 'Thông báo', 'Bạn chợ', 'Quà Tết'].indexOf(name)
        ],
      )
    }
    await home(a, 'Quản trị phố')
    await expect(a.getByText('Dòng tiền và hàng hóa')).toBeVisible()
    await snap(a, 'quan-tri')
    expect(failures).toEqual([])
  } finally {
    await a.context().close()
    await b.context().close()
  }
})
