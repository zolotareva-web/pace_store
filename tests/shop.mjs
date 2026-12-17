import { launch, ready, url } from './browser.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { products } from '../src/products.ts'
const browser = await launch(),
  checks = [],
  errors = [],
  failed = [],
  req = []
const p = await browser.newPage({
  viewport: { width: 1440, height: 900 },
  locale: 'ru-RU',
  reducedMotion: 'reduce',
})
p.setDefaultTimeout(4500)
p.on('pageerror', (e) => errors.push(String(e)))
p.on('console', (e) => {
  if (['warning', 'error'].includes(e.type())) errors.push(e.text().slice(0, 200))
})
p.on('request', (r) => {
  if (!r.url().startsWith(url) || r.method() !== 'GET') req.push(r.url())
})
const at = async (route) => {
  await p.goto(url + route)
  await ready(p)
}
const btn = (name, root = p) => root.getByRole('button', { name, exact: true })
const click = async (name, root) => btn(name, root).click()
const link = async (name) => p.getByRole('link', { name, exact: true }).first().click()
const L = (s) => p.locator(s)
const db = () => p.evaluate(() => JSON.parse(localStorage.getItem('pace.demo.v1')))
const contains = async (s) => assert.ok((await L('main').innerText()).includes(s), s)
const state = async () => {
  await p.waitForTimeout(70)
  return db()
}
const check = async (n, fn) => {
  try {
    await fn()
    checks.push(n)
    console.log('PASS', n)
  } catch (e) {
    failed.push([n, e.message.slice(0, 430)])
    console.log('FAIL', n, e.message.slice(0, 350))
    await p.screenshot({ path: 'qa/fail' + failed.length + '.png' })
  }
}
const clear = async () => {
  await p.evaluate(() => localStorage.removeItem('pace.demo.v1'))
}
const esc = () => p.keyboard.press('Escape')
try {
  await check('Главная и смена коллекций', async () => {
    await at('/')
    await click('Следующая коллекция')
    await contains('СТАРТА')
    await click('Предыдущая коллекция')
    await contains('ТЕМП')
    assert.equal(await L('html').getAttribute('lang'), 'ru')
    await link('Смотреть каталог')
    await L('.catalog .card').first().waitFor()
    assert.equal(await L('.card').count(), 30)
  })
  await check('Поиск и пустой ответ', async () => {
    await at('/')
    await click('Поиск')
    await L('dialog input').fill('Асфальт')
    await L('.suggest').first().waitFor()
    await click('Найти')
    await L('.searchline').waitFor()
    assert.ok((await L('.card').count()) >= 3)
    await L('.searchline input').fill('пустаяфраза')
    await click('Найти')
    await L('.empty').waitFor()
    await contains('ничего не нашли')
  })
  await check('Фильтры, общий остаток, сортировка, возврат, сброс', async () => {
    await at('/catalog/shoes')
    await L('aside input[aria-label="Цена до"]').fill('16000')
    await L('.tools select').selectOption('low')
    await p.waitForURL(/sort=low/)
    await L('.card h3').first().getByText('PACE Drift 06').waitFor()
    assert.equal(await L('.card h3').first().innerText(), 'PACE Drift 06')
    await L('aside').getByText('36', { exact: true }).click()
    await p.waitForURL(/size=36/)
    assert.ok(p.url().includes('size=36'))
    const u = p.url()
    await L('.card').filter({ hasText: 'Flow' }).getByRole('link').click()
    await L('.buy').waitFor()
    await contains('Цвет — Синий')
    await p.goBack()
    await L('.catalog').waitFor()
    assert.equal(p.url(), u)
    await click('Сбросить всё')
    await L('.card').nth(5).waitFor()
    assert.equal(await L('.card').count(), 6)
  })
  await check('Галерея, клавиатура и недоступный размер', async () => {
    await at('/product/flow-01')
    assert.ok(await btn('36').isDisabled())
    await click('Добавить в корзину')
    await contains('Выбери доступный размер')
    await click('Подошва')
    await click('Увеличить фотографию')
    await click('Приблизить')
    await esc()
    assert.equal(await L('dialog').count(), 0)
    await click('Цвет — Синий', L('.buy'))
    await L('.buy').getByText('Цвет — Синий', { exact: true }).waitFor()
    assert.ok(await btn('36').isEnabled())
  })
  await check('Избранное и восстановление после перезагрузки', async () => {
    await at('/product/flow-01')
    await L('.actions button').first().click()
    await p.reload()
    await ready(p)
    await link('Избранное, 1')
    await L('.card').waitFor()
    await L('.actions button').first().click()
    await contains('Пока здесь пусто')
  })
  await check('Корзина, лимит, замена варианта, удаление', async () => {
    await at('/product/flow-01')
    await click('42')
    await click('Добавить в корзину')
    await click('Увеличить количество')
    assert.ok(await btn('Увеличить количество').isDisabled())
    assert.equal((await state()).cart[0].qty, 2)
    await click('Уменьшить количество')
    await click('Изменить вариант')
    await L('dialog select').first().selectOption('Синий')
    await L('dialog select').nth(1).selectOption('42')
    await click('Применить')
    assert.equal((await state()).cart[0].color, 1)
    await click('Удалить PACE Flow 01')
    assert.equal((await state()).cart.length, 0)
    await esc()
  })
  const answer = async (n) => {
    await L('.options button').nth(n).click()
    await click('Далее')
  }
  await check('Подбор, проверка, правка, пропуск, результат', async () => {
    await at('/finder')
    await click('Далее')
    await contains('Выбери вариант')
    await answer(1)
    await click('Назад')
    await answer(5)
    await answer(1)
    await answer(0)
    await answer(0)
    await click('Пропустить')
    await L('.options button').last().click()
    await click('Показать результат')
    await L('.result').waitFor()
    await contains('PACE Glide 02')
    await p.screenshot({ path: 'case/match.png' })
    await click('Сравнить модели')
    await L('.comparison').waitFor()
    assert.equal(await L('.compareItem').count(), 3)
  })
  await check('Нет модели в бюджете и изменение ответов', async () => {
    await at('/finder/results')
    await click('Изменить ответы')
    await click('Начать заново')
    await answer(7)
    await answer(3)
    await answer(2)
    await answer(4)
    await answer(6)
    await L('.options button').first().click()
    await click('Показать результат')
    await contains('Точного совпадения нет')
    await click('Уточнить условия')
    await L('.options button').last().click()
    await click('Показать результат')
    await contains('PACE Terra 05')
  })
  await check('Сравнение, разница, корзина', async () => {
    await clear()
    await at('/compare')
    for (let i = 0; i < 3; i++) {
      await click('Добавить модель')
      await L('dialog .suggest').first().click()
    }
    assert.ok(await btn('Добавить модель').isDisabled())
    await click('Убрать PACE Tempo 03')
    const before = await L('.dataRow').count()
    await L('.check input').check()
    assert.ok((await L('.dataRow').count()) < before)
    await L('.compareItem select').nth(1).selectOption('42')
    await L('.compareItem .btn').first().click()
    await L('dialog').waitFor()
    assert.equal((await db()).cart.length, 1)
    await esc()
  })
  await check('Комплект, замена, сумма, размеры, сохранение', async () => {
    await clear()
    await at('/kit')
    await click('Марафон')
    await click('Первая пробежка')
    const price = async () => Number((await L('.kitSummary h2').innerText()).replace(/\D/g, ''))
    assert.equal(await price(), 22660)
    await L('.kitItem').first().getByText('Заменить').click()
    await L('dialog .suggest').first().click()
    assert.equal(await price(), 26660)
    await click('Убрать')
    assert.equal(await price(), 25770)
    await click('Всё в корзину')
    assert.ok((await L('[role=alert]').count()) > 0)

    for (const v of await L('.kitItem .variants label:last-child select').all())
      await v.selectOption(await v.locator('option:not(:disabled)').nth(1).getAttribute('value'))
    await click('Сохранить комплект')
    await at('/account')
    await L('a[href*="saved="]').first().click()
    await L('.kitSummary').waitFor()
    assert.equal(await price(), 25770)
    await click('Всё в корзину')
    await L('dialog').waitFor()
    assert.equal((await db()).cart.length, 3)
    await link('Открыть корзину')
    await L('.orderRow').first().waitFor()
  })
  await check('Оформление, валидация, сохранение без личных данных', async () => {
    await at('/cart')
    await link('Оформить заказ')
    await click('Сохранить заказ')
    assert.ok((await L('[role=alert]').count()) >= 4)
    await click('Заполнить примером')
    await L('.checkout select').selectOption('Самовывоз')
    await click('Сохранить заказ')
    await p.waitForURL('**/order/*')
    await contains('Заказ сохранён')
    await p.reload()
    await ready(p)
    await contains('Самовывоз')
    await p.screenshot({ path: 'case/receipt.png' })
    const d = await db()
    assert.equal(d.orders.length, 1)
    assert.equal(d.orders[0].items.length, 3)
    assert.equal(d.cart.length, 0)
    assert.ok(!/Саша|@|Примерск/.test(JSON.stringify(d)))
  })
  await check('Профиль, размеры и сброс', async () => {
    await at('/profile')
    await L('main select').nth(3).selectOption('42')
    await click('Сохранить профиль')
    await at('/account')
    await contains('42')
    await click('Очистить данные')
    await click('Удалить данные')
    assert.equal(await state(), null)
  })
  await check('Мобильная навигация, панель фильтров, клавиатура', async () => {
    await p.setViewportSize({ width: 320, height: 720 })
    await at('/')
    await btn('Меню').focus()
    await p.keyboard.press('Enter')
    await L('dialog').waitFor()
    await esc()
    await p.waitForTimeout(90)
    assert.equal(await p.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Меню')
    await click('Меню')
    await L('dialog').getByText('Кроссовки', { exact: true }).click()
    await click('Фильтры')
    await L('dialog').getByText('Для трейлраннинга', { exact: true }).click()
    await L('dialog .apply button').click()
    await L('dialog').waitFor({ state: 'detached' })
    assert.equal(await L('.card').count(), 1)
    await contains('Terra')
    assert.equal(await p.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches), true)
  })
  await check('Маршруты, локализация, карточки и локальные фото', async () => {
    for (const path of [
      '/',
      '/catalog',
      '/catalog/wear',
      '/catalog/gear',
      '/journal',
      '/journal/drop',
      '/journal/first-pair',
      '/journal/first-run',
      '/journal/surfaces',
      '/sizes',
      '/delivery',
      '/about',
      '/design-system',
      '/account',
      '/finder',
      '/checkout',
      '/kit',
      ...products.map((p) => '/product/' + p.slug),
    ]) {
      await at(path)
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 320, path)
      assert.doesNotMatch(await L('main').innerText(), /демо|вымышле|undefined|NaN|Загружаем/i, path)
    }
    assert.ok(products.flatMap((p) => p.images).every((n) => fs.existsSync('public' + n)))
  })
  await check('Консоль и сетевые запросы', async () => {
    assert.equal(errors.length, 0, errors.slice(0, 3).join(' '))
    assert.equal(req.length, 0)
  })
} finally {
  fs.writeFileSync(
    'qa/shop.json',
    JSON.stringify({ checks, errors: [...new Set(errors)].slice(0, 20), failed, req }, null, 2),
  )
  await browser.close()
}
if (failed.length) process.exitCode = 1
