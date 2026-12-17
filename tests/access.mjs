import { launch, ready, url } from './browser.mjs'
import fs from 'node:fs'
const b = await launch(),
  p = await b.newPage({
    locale: 'ru-RU',
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
  })
const fonts = [],
  report = {}
try {
  await p.goto(url + '/design-system')
  await ready(p)
  const session = await p.context().newCDPSession(p)
  await session.send('DOM.enable')
  await session.send('CSS.enable')
  await p.evaluate(async () => {
    for (const [i, name] of ['Golos Text', 'Unbounded', 'IBM Plex Mono'].entries()) {
      const tag = document.createElement('span')
      tag.style.fontFamily = name
      tag.style.fontWeight = String([500, 800, 400][i])
      tag.id = 'test' + i
      tag.textContent = 'Ёё Йй «Пример» — 14 990 ₽ · 8 мм'
      document.body.appendChild(tag)
      await document.fonts.load(tag.style.fontWeight + ' 16px "' + name + '"', tag.innerText)
    }
    await document.fonts.ready
  })
  const { root } = await session.send('DOM.getDocument')
  for (const i of [0, 1, 2]) {
    const { nodeId } = await session.send('DOM.querySelector', {
      nodeId: root.nodeId,
      selector: '#test' + i,
    })
    const f = await session.send('CSS.getPlatformFontsForNode', { nodeId })
    fonts.push(f)
    console.log(f)
  }
  for (const path of [
    '/',
    '/catalog/shoes',
    '/product/flow-01',
    '/finder',
    '/kit',
    '/compare',
    '/profile',
    '/journal',
    '/cart',
    '/checkout',
  ]) {
    await p.goto(url + path)
    await ready(p)
    if (path === '/compare') {
      await p.evaluate(() => {
        let k = 'pace.demo.v1'
        let v = JSON.parse(localStorage.getItem(k)) || {
          answers: { goal: -1, surface: -1, step: 0, budget: -1, likes: [], size: '', level: -1 },
          fav: [],
          kits: [],
          orders: [],
          profile: {},
        }
        v.cart = [{ id: 0, color: 0, size: '42', qty: 1 }]
        v.compare = [0, 1, 2]
        localStorage.setItem(k, JSON.stringify(v))
      })
      await p.reload()
      await ready(p)
    }
    await p.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' })
    report[path] = await p.evaluate(async () => {
      let r = await window.axe.run({
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
      })
      return r.violations.map((v) => [
        v.id,
        v.impact,
        v.nodes.length,
        v.nodes.slice(0, 2).map((n) => n.target),
      ])
    })
    console.log(path, JSON.stringify(report[path]))
  }
} finally {
  fs.writeFileSync('qa/access.json', JSON.stringify({ fonts, report }, null, 2))
  await b.close()
}
