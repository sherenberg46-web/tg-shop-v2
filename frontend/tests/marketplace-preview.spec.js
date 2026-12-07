import { test, expect } from '@playwright/test'

const games = [
  { id: 101, title: 'Demo PlayStation Game', platform: 'PS5', image_url: '/my-logo.jpg', price_byn: 60, price_byn_tr: 65, product_type: 'game', discount_pct: 50, is_preorder: false, rating: 90, editions: [] },
  { id: 102, title: 'Demo Xbox Game', platform: 'Xbox Series X', image_url: '/my-logo.jpg', price_byn: 90, product_type: 'game', discount_pct: 25, is_preorder: false, rating: 80, editions: [] },
]
test('marketplace home, mobile layout, filters and shortcuts without live API', async ({ page }) => {
  const fav = new Set()
  const unexpectedWrites = []
  await page.route('**/api/v1/**', async route => {
    const req = route.request()
    const url = new URL(req.url())
    const path = url.pathname.replace('/api/v1', '')
    const method = req.method()
    let data = []
    if (path === '/banners') data = [{ id: 1, title: 'Тестовая акция', subtitle: 'Проверка баннера', image_url: '/my-logo.jpg', link_url: '/sale', sort_order: 1 }]
    else if (path === '/settings') data = {}
    else if (path === '/products') data = url.searchParams.get('product_type') === 'topup' ? [] : url.searchParams.get('task_type') === 'preorders' ? [] : games
    else if (path === '/favourites') data = games.filter(p => fav.has(p.id))
    else if (/^\/favourites\/\d+$/.test(path) && ['POST','DELETE'].includes(method)) {
      const id = Number(path.split('/').pop())
      method === 'POST' ? fav.add(id) : fav.delete(id)
      data = { ok: true }
    } else if (method !== 'GET') unexpectedWrites.push(method + ' ' + path)
    await route.fulfill({ json: data })
  })
  // Never allow a test order or any request to a real store server.
  await page.route('https://**/*', route => route.abort())
  await page.goto('/')
  const platform = page.locator('.market-platforms')
  await expect(platform.getByRole('button')).toHaveCount(4)
  for (const label of ['Все','PlayStation','Xbox','Steam']) await expect(platform.getByRole('button', { name: label, exact: true })).toBeVisible()
  await expect(page.locator('.header .logo img')).toHaveAttribute('src','/my-logo.jpg')
  await expect(page.locator('.header .logo img')).toHaveJSProperty('complete',true)
  await expect(page.getByText('Тестовая акция', { exact: true })).toBeVisible()
  await expect(page.locator('.market-quick--subs svg')).toBeVisible()
  await expect(page.locator('.market-quick-grid button')).toHaveCount(4)
  await expect(page.locator('.market-shelf').first()).toContainText('Demo PlayStation Game')
  await expect(page.locator('.market-shelf').first()).toContainText('Demo Xbox Game')
  await page.locator('.market-shelf').first().getByRole('button',{name:'В избранное'}).first().click()
  await expect(page.locator('.market-shelf').first().getByRole('button',{name:'Убрать из избранного'}).first()).toHaveAttribute('aria-pressed','true')
  await platform.getByRole('button',{name:'Xbox',exact:true}).click()
  await expect(page.locator('.market-shelf').first()).toContainText('Demo Xbox Game')
  await expect(page.locator('.market-shelf').first()).not.toContainText('Demo PlayStation Game')
  await platform.getByRole('button',{name:'Steam',exact:true}).click()
  await expect(page.getByText('Пока нет товаров в этой подборке')).toBeVisible()
  await platform.getByRole('button',{name:'Все',exact:true}).click()
  await page.locator('.market-quick--subs').click()
  await expect(page.getByText('Подписки PS Plus',{exact:true})).toBeVisible()
  await page.getByRole('button',{name:'На главную'}).click()
  await page.locator('.market-quick--wallet').click()
  await expect(page.getByRole('button',{name:'На главную'})).toBeVisible()
  await page.getByRole('button',{name:'На главную'}).click()
  await page.locator('.market-quick--sale').click()
  await expect(page).toHaveURL(/\/sale$/)
  await page.locator('.nav-bar').getByRole('button',{name:'Поиск',exact:true}).click()
  await expect(page).toHaveURL(/\/all-games$/)
  await page.locator('.nav-bar').getByRole('button',{name:'Главная',exact:true}).click()
  await expect(page).toHaveURL(/\/$/)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
  expect(unexpectedWrites).toEqual([])
})
