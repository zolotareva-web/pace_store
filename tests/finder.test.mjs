import test from 'node:test'
import assert from 'node:assert/strict'
import { rank, blank } from '../src/finder.ts'
import { products, available, sizes, capacity, targetColor, ranges } from '../src/products.ts'
const get = (a) =>
  rank({ ...blank, level: 0, surface: 0, goal: 0, likes: [3], budget: 3, ...a }).matches.map(
    (m) => m.p.id,
  )
test('первые пробежки', () => assert.equal(get({})[0], 0))
test('стадион', () => assert.equal(get({ goal: 6, surface: 1, level: 2, likes: [2] })[0], 2))
test('марафон с мягкой амортизацией', () => assert.equal(get({ goal: 5, likes: [0] })[0], 1))
test('тропа', () => assert.deepEqual(get({ goal: 7, surface: 2 }), [4]))
test('бюджет на трейле', () => assert.deepEqual(get({ goal: 7, surface: 2, budget: 1 }), []))
test('противоречие', () => assert.deepEqual(get({ goal: 7, surface: 1 }), []))
test('нет размера в бюджете', () => assert.deepEqual(get({ size: '46', budget: 0 }), []))
test('резервный цвет', () => assert.equal(targetColor(products[0], '36'), 1))
test('уникальность', () => assert.equal(new Set(products.map((p) => p.slug)).size, 30))
test('максимум цены и наличие', () => {
  for (const size of sizes)
    for (let budget = 0; budget < 4; budget++)
      for (let surface = 0; surface < 4; surface++)
        for (const id of get({ size, budget, surface })) {
          const p = products[id]
          assert.ok(
            p.price <= ranges[budget] &&
              available(p, size) &&
              capacity(id, targetColor(p, size), size) > 0 &&
              p.shoe.surface.includes(surface),
          )
        }
})
