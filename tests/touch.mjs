import { launch, ready, url } from './browser.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const b = await launch(),
  report = []
try {
  for (const width of [320, 390, 768]) {
    const p = await b.newPage({
      viewport: {
        width,
        height: width === 320 ? 720 : width === 390 ? 844 : 1024,
      },
      hasTouch: true,
      isMobile: true,
      locale: 'ru-RU',
    })
    const errors = []
    p.setDefaultTimeout(5000)
    p.on('pageerror', (e) => errors.push(String(e)))
    p.on('request', (r) => {
      if (!r.url().startsWith(url) || r.method() !== 'GET')
        errors.push('request ' + r.url())
    })
    const tap = async (n) =>
      p.getByRole('button', { name: n, exact: true }).tap()
    const wait = async (path) => p.waitForURL('**/' + path)
    const check = async () => {
      await ready(p)
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      )
      assert.doesNotMatch(
        await p.locator('body').innerText(),
        /демо|вымышлен|не списыва|тестов|undefined|NaN/i,
      )
    }
    await p.goto(url)
    await check()
    await tap('Меню')
    await p.locator('dialog').getByText('Кроссовки', { exact: true }).tap()
    await wait('catalog/shoes')
    await check()
    await tap('Фильтры')
    await p
      .locator('dialog')
      .getByText('Для ежедневного бега', { exact: true })
      .tap()
    await p.locator('dialog .apply button').tap()
    await p.locator('.card a').first().tap()
    await wait('product/flow-01')
    await check()
    await tap('42')
    await tap('Добавить в корзину')
    await p.locator('dialog').waitFor()
    await p.evaluate(() => Promise.all(document.getAnimations().map(a => a.finished)))
    await p.screenshot({ path: 'case/touch-' + width + '-basket.png' })
    await p.locator('dialog').getByText('Оформить заказ').tap()
    await wait('checkout')
    await check()
    await tap('Заполнить примером')
    await tap('Сохранить заказ')
    await wait('order/*')
    await check()
    await p.reload()
    await check()
    assert.ok((await p.locator('main').innerText()).includes('Заказ сохранён'))
    const order = await p.evaluate(
      () => JSON.parse(localStorage.getItem('pace.demo.v1')).orders[0],
    )
    assert.ok(
      order.shipping === 390 &&
        order.items[0].size === '42' &&
        order.items[0].id === 0,
    )
    assert.doesNotMatch(JSON.stringify(order), /Саша|@|Примерск|000-00/)
    assert.deepEqual(errors, [])
    report.push({ width, items: order.items, shipping: order.shipping, errors })
    console.log(width, 'ok')
    await p.close()
  }
} finally {
  await b.close()
  fs.writeFileSync('qa/touch.json', JSON.stringify(report, null, 2))
}

