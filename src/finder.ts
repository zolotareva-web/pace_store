import { footwear, available, ranges, type Product, surfaces, prefs, goals } from './products.ts'
export type Answers = {
  step: number
  goal: number
  level: number
  surface: number
  likes: number[]
  size: string
  budget: number
  done: boolean
}
export const blank: Answers = {
  step: 0,
  goal: -1,
  level: -1,
  surface: -1,
  likes: [],
  size: '',
  budget: -1,
  done: false,
}
export function rank(a: Answers) {
  const possible = footwear.filter(
    (p) => p.shoe!.surface.includes(a.surface) && (a.goal !== 7 || p.shoe!.goals.includes(7)),
  )
  const fit = possible.filter((p) => !a.size || available(p, a.size))
  const matches = fit
    .filter((p) => p.price <= ranges[a.budget])
    .map((p) => {
      const s = p.shoe!,
        like = s.likes.filter((x) => a.likes.includes(x))
      const onGoal = s.goals.includes(a.goal)
      return {
        p,
        score: (onGoal ? 10 : 0) + like.length * 3 + (s.level.includes(a.level) ? 2 : 0),
        reasons: [
          'Покрытие — ' + surfaces[a.surface].toLowerCase() + '.',
          onGoal
            ? 'Под твою цель «' +
              goals[a.goal] +
              '» подходит назначение модели — ' +
              p.purpose.toLowerCase() +
              '.'
            : 'Ближайшая альтернатива по покрытию. Основное назначение — ' +
              p.purpose.toLowerCase() +
              '.',
          ...(like.length
            ? ['Твои приоритеты — ' + like.map((x) => prefs[x].toLowerCase()).join(', ') + '.']
            : []),
          s.build + '.',
        ],
      }
    })
    .sort((a, b) => b.score - a.score || a.p.price - b.p.price)
  return {
    matches,
    issue: !possible.length
      ? 'Для трейла выбери пересечённую местность или разные покрытия.'
      : !fit.length
        ? 'Для этого покрытия нет пар твоего размера. Проверь размер или измени покрытие.'
        : 'В выбранном бюджете нет пар с такими параметрами. Попробуй повысить предел цены.',
  }
}
export type Item = { id: number; color: number; size: string; qty: number }
export const choice = (p: Product, color = 0): Item => ({
  id: p.id,
  color,
  size: p.sizes.length === 1 ? p.sizes[0] : '',
  qty: 1,
})
