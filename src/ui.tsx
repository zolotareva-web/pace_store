import { useLayoutEffect, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, ChartNoAxesColumn, Heart, X } from 'lucide-react'
import { products, colors, capacity, pathFor, money, type Product } from './products'
import { useShop } from './store'
import { type Item, choice } from './finder'
export function Modal({
  title,
  children,
  close,
  wide = false,
}: {
  title: string
  children: ReactNode
  close: () => void
  wide?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const d = ref.current!,
      trigger = document.activeElement as HTMLElement
    d.showModal()
    d.querySelector<HTMLInputElement>('input[type=search]')?.focus()
    return () => {
      d.close()
      trigger?.focus({ preventScroll: true })
    }
  }, [])
  return (
    <dialog
      className={wide ? 'wide' : ''}
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="inside">
        <div className="between dialoghead">
          <h2>{title}</h2>
          <button aria-label="Закрыть" className="icon" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function Photo({
  p,
  c = 0,
  alt,
  high = false,
}: {
  p: Product
  c?: number
  alt?: string
  high?: boolean
}) {
  const src = p.images[c]
  return (
    <img
      className="studio"
      src={src}
      srcSet={src.replace('.webp', '-s.webp') + ' 320w, ' + src + ' 620w'}
      sizes={high ? '760px' : '(max-width:640px) 48vw, 370px'}
      loading={high ? 'eager' : 'lazy'}
      alt={
        alt ??
        p.name +
          ' — ' +
          (p.colors[c] || ['', '', 'В три четверти', 'Вид сверху', 'Протектор', 'Материал'][c])
      }
    />
  )
}
export function Colors({ p, c, set }: { p: Product; c: number; set: (n: number) => void }) {
  return (
    <div className="row swatches">
      {p.colors.map((n, i) => (
        <button
          type="button"
          aria-pressed={i === c}
          aria-label={'Цвет — ' + n}
          title={n}
          key={n}
          onClick={() => set(i)}
        >
          <i style={{ background: colors[n] }} />
        </button>
      ))}
    </div>
  )
}
export function Actions({ p, full = false }: { p: Product; full?: boolean }) {
  const { db, toggle } = useShop()
  return (
    <div className={'row actions ' + (full ? 'full' : '')}>
      {(['fav', 'compare'] as const).map((f) => {
        const liked = f === 'fav',
          active = db[f].includes(p.id),
          label = liked ? (active ? 'В избранном' : 'В избранное') : active ? 'В сравнении' : 'Сравнить'
        return (
          (liked || p.shoe) && (
            <button
              key={f}
              onClick={() => toggle(f, p.id)}
              className="icon"
              title={label}
              aria-label={label + ' — ' + p.name}
              aria-pressed={active}
            >
              {liked ? (
                <Heart fill={active ? 'currentColor' : 'none'} />
              ) : (
                <ChartNoAxesColumn strokeWidth={2.2} />
              )}
              {full && label}
            </button>
          )
        )
      })}
    </div>
  )
}
export function Card({ id, color = 0 }: { id: number; color?: number }) {
  const p = products[id],
    [c, set] = useState(color)
  useEffect(() => set(color), [color])
  return (
    <article className="card">
      <Link to={pathFor(p, c)}>
        <div className="tile">
          <Photo p={p} c={c} />
        </div>
        <div className="between productTitle">
          <h3>{p.name}</h3>
          <b>{money(p.price)}</b>
        </div>
        <div className="muted">{p.purpose}</div>
      </Link>
      <Colors p={p} c={c} set={set} />
      <Actions p={p} />
    </article>
  )
}
export function Grid({ ids }: { ids: number[] }) {
  return (
    <div className="grid">
      {ids.map((id) => (
        <Card key={id} id={id} />
      ))}
    </div>
  )
}
export function Line({ title, to, label }: { title: string; to?: string; label?: string }) {
  return (
    <div className="between line">
      <h2>{title}</h2>
      {to && (
        <Link className="more" to={to}>
          {label}
          <ArrowUpRight />
        </Link>
      )}
    </div>
  )
}
export function Empty({
  title,
  sub,
  to = '/catalog',
  label = 'Смотреть каталог',
}: {
  title: string
  sub?: string
  to?: string
  label?: string
}) {
  return (
    <div className="empty">
      <h2>{title}</h2>
      <p>{sub}</p>
      <Link className="btn" to={to}>
        {label}
        <ArrowUpRight />
      </Link>
    </div>
  )
}
export function Select({
  label,
  values,
  value,
  set,
  disabled = [],
}: {
  label: string
  values: string[]
  value: string
  set: (v: string) => void
  disabled?: string[]
}) {
  return (
    <label className="select">
      {label}
      <select value={value} onChange={(e) => set(e.target.value)}>
        {values.map((v) => (
          <option key={v} disabled={disabled.includes(v)} value={v}>
            {v || 'Выбери'}
            {disabled.includes(v) ? ' — нет' : ''}
          </option>
        ))}
      </select>
    </label>
  )
}
export function Variants({ item, on }: { item: Item; on: (x: Item) => void }) {
  const p = products[item.id]
  return (
    <div className="variants">
      <Select
        label="Цвет"
        value={p.colors[item.color]}
        values={p.colors}
        set={(v) => on(choice(p, p.colors.indexOf(v)))}
      />
      <Select
        label={p.shoe ? 'Размер EU' : 'Размер'}
        value={item.size}
        values={p.sizes.length === 1 ? p.sizes : ['', ...p.sizes]}
        disabled={p.sizes.filter((s) => !capacity(p.id, item.color, s))}
        set={(size) => on({ ...item, size })}
      />
    </div>
  )
}
export function Lanes() {
  return (
    <svg
      aria-hidden="true"
      className="lanes"
      viewBox="0 0 500 240"
      fill="none"
      preserveAspectRatio="none"
    >
      {[0, 14, 28].map((y) => (
        <path
          key={y}
          d={'M-20 ' + (250 + y) + ' Q320 ' + (205 + y) + ' 550 ' + (-18 + y)}
          stroke="currentColor"
          strokeWidth="2"
        />
      ))}
    </svg>
  )
}
