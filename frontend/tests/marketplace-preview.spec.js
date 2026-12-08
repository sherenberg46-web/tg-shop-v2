import { test, expect } from '@playwright/test'

test('isolated preview: mobile marketplace, subscription periods and all wallet regions', async ({ page }) => {
  const apiRequests=[]
  page.on('request',req=>{if(/\/api\/v1\//.test(req.url()))apiRequests.push(req.method()+' '+req.url())})
  await page.route('https://**/*',route=>route.abort())
  await page.goto('/')
  const platform=page.locator('.market-platforms')
  await expect(platform.getByRole('button')).toHaveCount(4)
  for(const label of ['Все','PlayStation','Xbox','Steam']) await expect(platform.getByRole('button',{name:label,exact:true})).toBeVisible()
  await expect(page.locator('.header .logo img')).toHaveAttribute('src','/my-logo.jpg')
  await expect(page.locator('.market-quick-grid button')).toHaveCount(4)
  const shelf=page.locator('.market-shelf').first()
  await expect(shelf).toContainText('Cyberpunk 2077')
  await shelf.getByRole('button',{name:'В избранное'}).first().click()
  await expect(shelf.getByRole('button',{name:'Убрать из избранного'}).first()).toHaveAttribute('aria-pressed','true')
  await platform.getByRole('button',{name:'Xbox',exact:true}).click()
  await expect(shelf).toContainText('Forza Horizon 5')
  await expect(shelf).not.toContainText('Cyberpunk 2077')
  await platform.getByRole('button',{name:'Все',exact:true}).click()
  await page.locator('.market-quick--subs').click()
  await expect(page).toHaveURL(/section=subs/)
  const subscriptions=page.getByRole('region',{name:'Подписки PS Plus'})
  await expect(subscriptions.locator('a.market-plan-card')).toHaveCount(3)
  const ea=page.getByRole('region',{name:'EA Play',exact:true})
  const ubi=page.getByRole('region',{name:'Ubisoft+ Classics',exact:true})
  const gta=page.getByRole('region',{name:'GTA+',exact:true})
  await expect(ea.getByRole('link',{name:/EA Play 1 мес. 40 BYN/})).toBeVisible()
  await ea.getByRole('button',{name:'12 мес.',exact:true}).click()
  await expect(ea.getByRole('link',{name:/EA Play 12 мес. 120 BYN/})).toBeVisible()
  await expect(ubi.getByRole('link',{name:/30 BYN/})).toBeVisible()
  await expect(gta.getByRole('link',{name:/35 BYN/})).toBeVisible()
  await page.getByRole('button',{name:'🇹🇷 Турция',exact:true}).click()
  await expect(ea.getByRole('link',{name:/EA Play 12 мес. 145 BYN/})).toBeVisible()
  await expect(ubi.getByRole('link',{name:/35 BYN/})).toBeVisible()
  await expect(gta.getByRole('link',{name:/35 BYN/})).toBeVisible()
  await subscriptions.getByRole('button',{name:'1 мес.',exact:true}).click()
  await subscriptions.getByRole('link',{name:/Essential 1 мес. 55 BYN/}).click()
  await expect(page.getByRole('heading',{name:'PS Plus Essential 1 мес. TR',exact:true})).toBeVisible()
  await page.getByRole('button',{name:/Добавить в корзину.*55 BYN/}).click()
  await expect(page.getByRole('button',{name:/Добавлено в корзину/})).toBeVisible()
  await page.goBack()
  await expect(page).toHaveURL(/section=subs/)
  await page.getByRole('button',{name:'На главную'}).click()
  await page.locator('.market-quick--wallet').click()
  await expect(page).toHaveURL(/section=wallet/)
  const wallet=page.getByRole('region',{name:'Пополнение кошелька'})
  for(const [name,count] of [['Украина',6],['Турция',10],['Польша',9],['Индия',9]]) {
    await wallet.getByRole('button',{name:new RegExp(name)}).click()
    await expect(wallet.locator('a.market-wallet-card')).toHaveCount(count)
    await expect(wallet.getByRole('button',{name:new RegExp(name)})).toHaveAttribute('aria-pressed','true')
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy()
    const cover=wallet.locator('.market-wallet-card .market-service-cover').first()
    const image=cover.locator('img')
    await expect(image).toHaveCSS('object-fit','contain')
    await expect(image).toHaveAttribute('loading','lazy')
    await expect(image).toHaveAttribute('decoding','async')
  }
  await wallet.getByRole('button',{name:/Турция/}).click()
  await wallet.getByRole('link',{name:/PS Store TR 250 лир/}).click()
  await expect(page.getByRole('heading',{name:'PS Store TR 250 лир',exact:true})).toBeVisible()
  await page.getByRole('button',{name:/Добавить в корзину/}).click()
  await expect(page.getByRole('button',{name:/Добавлено в корзину/})).toBeVisible()
  await page.goBack()
  await expect(page).toHaveURL(/section=wallet/)
  await page.getByRole('button',{name:'На главную'}).click()
  await page.locator('.market-quick--sale').click()
  await expect(page).toHaveURL(/\/sale$/)
  expect(apiRequests).toEqual([])
})

const walletDenominations = {
  Украина: [400, 600, 1000, 2000, 3000, 4000],
  Турция: [250, 500, 750, 1000, 1500, 2000, 2500, 3000, 4000, 5000],
  Польша: [50, 100, 200, 300, 350, 500, 650, 900, 1100],
  Индия: [1000, 2000, 3000, 4000, 5000, 6000, 7000, 8000, 9000],
}

async function expectLoaded(image) {
  await image.scrollIntoViewIfNeeded()
  await expect.poll(() => image.evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true)
}

for (const width of [320, 375, 390, 430]) {
  test(`wallet and subscription artwork at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 750 })
    await page.route('https://**/*', route => route.abort())
    await page.goto('/?section=wallet')
    const wallet = page.getByRole('region', { name: 'Пополнение кошелька' })
    for (const [region, amounts] of Object.entries(walletDenominations)) {
      await wallet.getByRole('button', { name: new RegExp(region) }).click()
      const cards = wallet.locator('a.market-wallet-card')
      await expect(cards).toHaveCount(amounts.length)
      const boxes = await cards.evaluateAll(links => links.map(link => {
        const { width, height, top } = link.getBoundingClientRect()
        return { width, height, top }
      }))
      expect(boxes.filter(box => box.top === boxes[0].top)).toHaveLength(width === 320 ? 2 : 3)
      for (const [index, amount] of amounts.entries()) {
        const card = cards.nth(index)
        expect(boxes[index].width).toBeLessThanOrEqual(116)
        expect(boxes[index].height).toBeGreaterThan(44)
        await expect(card).toHaveAccessibleName(new RegExp(` ${amount} .+ BYN`))
        await expectLoaded(card.locator('img'))
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    }

    await page.goto('/?section=subs')
    const plans = page.locator('.market-plan-card')
    await expect(plans).toHaveCount(6)
    for (const image of await plans.locator('img').all()) {
      await expect(image).toHaveAttribute('loading', 'lazy')
      await expect(image).toHaveAttribute('decoding', 'async')
      await expectLoaded(image)
      expect(await image.evaluate(img => img.naturalWidth / img.naturalHeight)).toBeCloseTo(16 / 9)
    }
    const psPlus = page.getByRole('region', { name: 'Подписки PS Plus' })
    for (const [region, prices] of [
      ['🇺🇦 Украина', [[40, 50, 60], [80, 120, 130], [160, 260, 280]]],
      ['🇹🇷 Турция', [[55, 80, 80], [140, 185, 190], [290, 450, 530]]],
    ]) {
      await page.getByRole('button', { name: region, exact: true }).click()
      for (const [index, months] of [1, 3, 12].entries()) {
        await psPlus.getByRole('button', { name: `${months} мес.`, exact: true }).click()
        for (const [tierIndex, tier] of ['Essential', 'Extra', 'Deluxe'].entries()) {
          await expect(psPlus.getByRole('link', { name: `${tier} ${months} мес. ${prices[index][tierIndex]} BYN` })).toBeVisible()
        }
      }
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  })
}
