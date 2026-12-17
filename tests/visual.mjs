import { sizes, launch, url, ready } from './browser.mjs'
import sharp from 'sharp'
import fs from 'node:fs'
const browser = await launch(),
  round = process.argv[2] || 'final',
  out = 'case/' + round
fs.mkdirSync(out, { recursive: true })
const routes = {
  home: '/',
  catalog: '/catalog/shoes',
  product: '/product/flow-01',
  finder: '/finder',
  kit: '/kit',
  journal: '/journal',
  compare: '/compare',
  cart: '/cart',
  checkout: '/checkout',
  system: '/design-system',
  article: '/journal/drop',
}
const report = []
const pages = process.argv.slice(3)
try {
  for (const [width, height] of sizes) {
    const p = await browser.newPage({
      viewport: { width, height },
      locale: 'ru-RU',
      reducedMotion: 'reduce',
    })
    p.on('pageerror', (e) => console.log('Error', String(e)))
    for (const key of pages.length ? pages : Object.keys(routes)) {
      await p.goto(url + routes[key])
      await ready(p)
      if (['compare', 'cart', 'checkout'].includes(key)) {
        await p.evaluate(() => {
          const id = 'pace.demo.v1',
            d = JSON.parse(localStorage.getItem(id) || 'null') || {
              answers: { goal: -1, surface: -1, step: 0, budget: -1, likes: [], size: '', level: -1 },
              fav: [],
              kits: [],
              orders: [],
              profile: {},
            }
          d.compare = [0, 1, 2]
          d.cart = [{ id: 0, color: 0, size: '42', qty: 1 }]
          localStorage.setItem(id, JSON.stringify(d))
        })
        await p.reload()
        await ready(p)
      }
      const detail = await p.evaluate(() => ({
        overflow: document.documentElement.scrollWidth - innerWidth,
        broken: [...document.images].filter((i) => i.complete && !i.naturalWidth).map((i) => i.src),
        title: document.title,
        fonts: [...document.fonts]
          .filter((f) => f.status === 'loaded')
          .map((f) => f.family + ' ' + f.weight),
      }))
      if (detail.overflow || detail.broken.length) console.log(width, key, detail)
      const snap = await p.screenshot({
        path: out + '/' + width + '-' + key + '.png',
        animations: 'disabled',
      })
      await sharp(snap)
        .resize(Math.min(width, 940))
        .jpeg({ quality: 89 })
        .toFile('qa/' + width + key + '.jpg')
      report.push({ width, height, key, ...detail })
    }
    console.log(width)
    await p.close()
  }
} finally {
  fs.writeFileSync('qa/' + round + '.json', JSON.stringify(report, null, 2))
  await browser.close()
}
