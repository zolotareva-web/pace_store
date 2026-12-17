import { launch, ready, url } from './browser.mjs'
import sharp from 'sharp'
import fs from 'node:fs'
const b = await launch()
try {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 }, locale: 'ru-RU' })
  await p.goto(url)
  await ready(p)
  for (const path of ['/', '/product/tempo-03', '/catalog', '/kit']) {
    await p.goto(url + path)
    await ready(p)
    await p.evaluate(async () => {
      for (const img of document.images) img.loading = 'eager'
      await Promise.all([...document.images].map((el) => el.decode()))
    })
    await p.waitForTimeout(600)
    const name = path.split('/').pop() || 'all'
    const shot = await p.screenshot({ path: 'case/' + name + '-full.jpg', quality: 92, fullPage: true })
    await sharp(shot)
      .resize(510)
      .jpeg({ quality: 90 })
      .toFile('qa/' + name + '-full.jpg')
  }
  const mobile = await b.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    locale: 'ru-RU',
  })
  await mobile.goto(url)
  await ready(mobile)
  await mobile.waitForTimeout(650)
  const shots = []
  const frame = async (delay = 150) => {
    shots.push([await mobile.screenshot({ type: 'jpeg', quality: 92 }), delay])
  }
  const animate = async (fn) => {
    await frame(800)
    await fn()
    for (let i = 0; i < 8; i++) await frame(80)
    await frame(950)
  }
  await animate(() => mobile.locator('header .mobile').tap())
  await animate(() => mobile.locator('dialog').getByText('Подбор обуви').tap())
  await mobile.locator('.options button').first().tap()
  await animate(() => mobile.getByText('Далее', { exact: true }).tap())
  await mobile.locator('.options button').first().tap()
  await animate(() => mobile.getByText('Далее', { exact: true }).tap())
  const rgb = Buffer.concat(
    await Promise.all(shots.map(([s]) => sharp(s).removeAlpha().raw().toBuffer())),
  )
  await sharp(rgb, { raw: { width: 390, height: 844 * shots.length, channels: 3, pageHeight: 844 } })
    .webp({ quality: 82, loop: 0, delay: shots.map(([_, d]) => d) })
    .toFile('case/finder-motion.webp')
  const info = await sharp('case/finder-motion.webp', { animated: true }).metadata()
  console.log('motion', info.pages, info.pageHeight)
} finally {
  await b.close()
}
