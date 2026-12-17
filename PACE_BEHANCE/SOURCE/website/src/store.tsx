import { createContext, useContext, useState, useEffect, type ReactNode, useRef } from 'react'
import { capacity, products } from './products'
import { blank, type Answers, type Item } from './finder'
export type Kit = { scenario: number; parts: Item[]; off: number[] }
export type Order = { code: string; items: Item[]; shipping: number; method: string; date: string }
type Data = {
  cart: Item[]
  fav: number[]
  compare: number[]
  answers: Answers
  kits: Kit[]
  orders: Order[]
  profile: Record<string, string>
}
const empty: Data = { cart: [], fav: [], compare: [], answers: blank, kits: [], orders: [], profile: {} }
const key = 'pace.demo.v1'
export const sum = (items: Item[]) => items.reduce((s, i) => s + products[i.id].price * i.qty, 0)
export const shipping = (amount: number) => (amount >= 15000 || !amount ? 0 : 390)
function read(): Data {
  try {
    const v = JSON.parse(localStorage.getItem(key) || 'null')
    if (
      v &&
      Object.keys(empty).every((k) => k in v) &&
      [...v.fav, ...v.compare, ...v.cart.map((x: Item) => x.id)].every((id) => products[id]) &&
      Array.isArray(v.answers.likes) &&
      Array.isArray(v.kits) &&
      Array.isArray(v.orders)
    )
      return v
  } catch {}
  return empty
}
type Panel = 'menu' | 'bag' | 'search' | ''
function useShopState() {
  const [db, set] = useState(read),
    [panel, open] = useState<Panel>(''),
    [message, say] = useState(''),
    timer = useRef(0)
  const notice = (s: string) => {
    clearTimeout(timer.current)
    say(s)
    timer.current = window.setTimeout(() => say(''), 2800)
  }
  function patch(d: Partial<Data>) {
    set((prev) => ({ ...prev, ...d }))
  }
  useEffect(() => {
    try {
      if (db === empty) localStorage.removeItem(key)
      else localStorage.setItem(key, JSON.stringify(db))
    } catch {
      notice('Сохранение недоступно. Данные останутся до перезагрузки.')
    }
  }, [db])
  function toggle(field: 'fav' | 'compare', id: number) {
    const ids = db[field],
      has = ids.includes(id)
    if (!has && field === 'compare' && ids.length === 3)
      return notice('Можно сравнить до трёх моделей. Убери одну из списка.')
    patch({ [field]: has ? ids.filter((x) => x !== id) : [...ids, id] })
    notice(
      field === 'fav'
        ? has
          ? 'Убрали из избранного'
          : 'В избранном'
        : has
          ? 'Убрали из сравнения'
          : 'Добавили к сравнению',
    )
  }
  function basket(items: Item[], replace = -1) {
    const next = db.cart.filter((_, idx) => idx !== replace).map((x) => ({ ...x }))
    for (const it of items) {
      const existing = next.find((x) => x.id === it.id && x.color === it.color && x.size === it.size)
      const qty = (existing?.qty || 0) + it.qty
      if (!it.size || qty < 1 || qty > capacity(it.id, it.color, it.size)) {
        notice(products[it.id].name + ' — проверь размер и количество в корзине')
        return false
      }
      if (existing) existing.qty = qty
      else next.splice(replace >= 0 ? replace : next.length, 0, { ...it })
    }
    patch({ cart: next })
    if (replace < 0) open('bag')
    return true
  }
  return {
    db,
    patch,
    panel,
    open,
    message,
    notice,
    toggle,
    basket,
    reset: () => {
      set(empty)
      notice('Данные на этом устройстве удалены')
    },
  }
}
const Shop = createContext<ReturnType<typeof useShopState> | null>(null)
export const useShop = () => useContext(Shop)!
export function Provider({ children }: { children: ReactNode }) {
  return <Shop.Provider value={useShopState()}>{children}</Shop.Provider>
}
