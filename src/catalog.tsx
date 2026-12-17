import { useState, useEffect } from 'react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom'
import { Search, SlidersHorizontal, X, ZoomIn, ArrowRight, Plus, Minus } from 'lucide-react'
import {
  categories,
  products,
  goals,
  surfaces,
  spec,
  money,
  capacity,
  pathFor,
  type Product,
  type Category,
} from './products'
import { useShop } from './store'
import { Card, Grid, Photo, Line, Colors, Actions, Modal, Empty } from './ui'
const normalize = (q: string) => q.toLowerCase().replaceAll('ё', 'е')
export function search(q: string) {
  const words = normalize(q).trim().split(/\s+/)
  return products.filter((p) => {
    const text = normalize(
      [
        p.name,
        'беговые для бега',
        categories[p.category],
        p.kind,
        p.description,
        p.colors.join(' '),
        ...Object.values(spec(p)),
        p.shoe?.goals.map((i) => goals[i]).join(' '),
      ].join(' '),
    )
    return words.every((w) => text.includes(w) || (w.length > 4 && text.includes(w.slice(0, -1))))
  })
}
const fields: Record<string, string> = {
  kind: 'Тип товара',
  purpose: 'Назначение',
  surface: 'Покрытие',
  soft: 'Амортизация',
  size: 'Размер',
  color: 'Цвет',
  goal: 'Цель',
  min: 'Цена от',
  max: 'Цена до',
}
const values = (p: Product, k: string) =>
  k === 'size'
    ? p.sizes
    : k === 'color'
      ? p.colors
      : k === 'kind'
        ? [p.kind]
        : k === 'purpose'
          ? [p.purpose]
          : !p.shoe
            ? []
            : k === 'goal'
              ? p.shoe.goals.map((i) => goals[i])
              : k === 'soft'
                ? [p.shoe.soft]
                : p.shoe.surface.map((i) => surfaces[i])
const multi = ['kind', 'purpose', 'surface', 'soft', 'size', 'color', 'goal']
function matchingColor(p: Product, u: URLSearchParams) {
  const sizes = u.getAll('size'),
    cols = u.getAll('color')
  return p.colors.findIndex(
    (c, i) =>
      (!cols.length || cols.includes(c)) &&
      p.sizes.some((s) => (!sizes.length || sizes.includes(s)) && capacity(p.id, i, s) > 0),
  )
}
function filter(base: Product[], u: URLSearchParams) {
  const list = base.filter(
    (p) =>
      p.price >= Number(u.get('min') || 0) &&
      p.price <= Number(u.get('max') || Infinity) &&
      multi.every((k) => !u.has(k) || u.getAll(k).some((v) => values(p, k).includes(v))) &&
      matchingColor(p, u) !== -1,
  )
  return u.get('sort') === 'low'
    ? list.sort((a, b) => a.price - b.price)
    : u.get('sort') === 'high'
      ? list.sort((a, b) => b.price - a.price)
      : list
}
export function Catalog() {
  const cat = useParams().category as Category,
    [u, set] = useSearchParams(),
    [draft, edit] = useState<URLSearchParams | null>(null)
  const searching = useLocation().pathname === '/search',
    q = u.get('q') || '',
    catName = categories[cat]
  const base = search(q).filter((p) => !cat || cat === p.category)
  const active = [...u.entries()].filter(([k]) => fields[k]),
    list = filter(base, u)
  if (cat && !Object.hasOwn(categories, cat)) return <Empty title="Категория не найдена" />
  function clear(params: URLSearchParams) {
    const copy = new URLSearchParams(params)
    Object.keys(fields).forEach((k) => copy.delete(k))
    return copy
  }
  function change(k: string, v: string, params = u) {
    const copy = new URLSearchParams(params)
    if (multi.includes(k)) {
      if (copy.getAll(k).includes(v)) copy.delete(k, v)
      else copy.append(k, v)
    } else if (v) copy.set(k, v)
    else copy.delete(k)
    if (draft) edit(copy)
    else set(copy, { replace: true })
  }
  function filters(params: URLSearchParams) {
    return (
      <>
        <div className="between">
          <b>Цена, ₽</b>
          <button
            className="textlink"
            onClick={() => (draft ? edit(clear(params)) : set(clear(params)))}
          >
            Сбросить
          </button>
        </div>
        <div className="row prices">
          {['min', 'max'].map((k, i) => (
            <input
              type="number"
              key={k}
              min={0}
              aria-label={fields[k]}
              placeholder={i ? 'До' : 'От'}
              value={params.get(k) || ''}
              onChange={(e) => change(k, e.target.value, params)}
            />
          ))}
        </div>
        {multi.map((k) => {
          const opts = [...new Set(base.flatMap((p) => values(p, k)))]
          return (
            !!opts.length && (
              <details key={k} open={k === 'kind' || k === 'size' || params.has(k)}>
                <summary>
                  {fields[k]} {params.has(k) && '(' + params.getAll(k).length + ')'}
                </summary>
                {opts.map((v) => (
                  <label key={v} className="check">
                    <input
                      type="checkbox"
                      checked={params.getAll(k).includes(v)}
                      onChange={() => change(k, v, params)}
                    />
                    {v}
                  </label>
                ))}
              </details>
            )
          )
        })}
      </>
    )
  }
  return (
    <div className="wrap page">
      <h1>
        {searching ? 'Результаты поиска' : catName || 'Каталог'} <small>{list.length}</small>
      </h1>
      {searching ? (
        <form className="row searchline" key={q}>
          <input aria-label="Запрос" type="search" defaultValue={q} name="q" placeholder="Что ищешь?" />
          <button className="btn" aria-label="Найти">
            <Search />
          </button>
        </form>
      ) : (
        <div className="row tabs">
          <Link aria-current={!cat} to="/catalog">
            Все товары
          </Link>
          {Object.entries(categories).map(([v, n]) => (
            <Link key={v} aria-current={cat === v} to={'/catalog/' + v}>
              {n}
            </Link>
          ))}
        </div>
      )}
      <div className="between tools">
        <button className="row" onClick={() => edit(new URLSearchParams(u))}>
          <SlidersHorizontal />
          Фильтры {active.length || ''}
        </button>
        <select
          aria-label="Сортировка"
          value={u.get('sort') || ''}
          onChange={(e) => change('sort', e.target.value)}
        >
          <option value="">По умолчанию</option>
          <option value="low">Сначала дешевле</option>
          <option value="high">Сначала дороже</option>
        </select>
      </div>
      {!!active.length && (
        <div className="row tags">
          {active.map(([k, v]) => (
            <button className="row" key={k + v} onClick={() => change(k, multi.includes(k) ? v : '')}>
              {multi.includes(k) ? v : fields[k] + ' ' + v}
              <X size={15} />
            </button>
          ))}
          <button className="textlink" onClick={() => set(clear(u))}>
            Сбросить всё
          </button>
        </div>
      )}
      <div className="catalog">
        <aside>{filters(u)}</aside>
        {list.length ? (
          <div className="grid" aria-label="Результаты">
            {list.map((p) => (
              <Card key={p.id} id={p.id} color={matchingColor(p, u)} />
            ))}
          </div>
        ) : (
          <Empty
            title={q ? 'По запросу «' + q + '» ничего не нашли' : 'Нет подходящих товаров'}
            sub="Проверь запрос или сними часть фильтров."
            to="/catalog"
            label="Вернуться в каталог"
          />
        )}
      </div>
      {draft && (
        <Modal title="Фильтры" close={() => edit(null)}>
          {filters(draft)}
          <div className="apply">
            <button
              className="btn block"
              onClick={() => {
                set(draft)
                edit(null)
              }}
            >
              Показать товары · {filter(base, draft).length}
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
export function Wishlist() {
  const { db } = useShop()
  return (
    <div className="wrap page">
      <h1>Избранное</h1>
      {db.fav.length ? (
        <Grid ids={db.fav} />
      ) : (
        <Empty title="Пока здесь пусто" sub="Нажми на сердечко у товара, чтобы сохранить его здесь." />
      )}
    </div>
  )
}
export function Diagram({ p, c = 0 }: { p: Product; c?: number }) {
  const s = p.shoe!
  return (
    <div className="diagram">
      <Photo p={p} c={c} />
      <div className="between mono">
        <span>Носок · {s.heel - s.drop} мм</span>
        <span>Пятка · {s.heel} мм</span>
      </div>
      <svg viewBox="0 0 400 62" aria-hidden="true">
        <path
          fill="#244ce8"
          d={'M20 ' + (55 - s.heel + s.drop) + ' L380 ' + (55 - s.heel) + 'V55H20Z'}
        />
        <path d="M20 5V57M380 5V57" stroke="#20211f" strokeDasharray="3" />
      </svg>
      <b>Перепад — {s.drop} мм</b>
      <p>Разница между высотой подошвы под пяткой и передней частью стопы.</p>
    </div>
  )
}
export function ProductPage() {
  const { slug } = useParams(),
    p = products.find((x) => x.slug === slug),
    [u, set] = useSearchParams(),
    { db, basket } = useShop()
  const c = u.get('color') === '1' ? 1 : 0,
    [angle, view] = useState(c),
    [size, pick] = useState(''),
    [zoom, setZoom] = useState(0),
    [err, error] = useState('')
  useEffect(() => {
    view(c)
    pick('')
    error('')
  }, [c])
  if (!p) return <Empty title="Товар не найден" />
  const names = ['Вид спереди', 'Второй цвет', 'В три четверти', 'Вид сверху', 'Подошва', 'Фактура'],
    shots = c || !p.shoe ? [c] : [0, 2, 3, 4, 5]
  const add = () => {
    if (!size) return error('Выбери доступный размер')
    basket([{ id: p.id, color: c, size, qty: 1 }])
  }
  return (
    <div className="wrap page">
      <div className="crumb">
        <Link to="/catalog">Каталог</Link> /{' '}
        <Link to={'/catalog/' + p.category}>{categories[p.category]}</Link> / {p.name}
      </div>
      <div className="split pdp">
        <div>
          <button
            className={'gallery tile angle' + angle}
            onClick={() => setZoom(1)}
            aria-label="Увеличить фотографию"
          >
            <Photo
              key={angle}
              p={p}
              c={angle}
              high
              alt={p.name + ' — ' + (angle < 2 ? p.colors[c] : names[angle])}
            />
            <ZoomIn />
          </button>
          {shots.length > 1 && (
            <div className="thumbs">
              {shots.map((i) => (
                <button
                  key={i}
                  className="tile"
                  onClick={() => view(i)}
                  aria-pressed={angle === i}
                  aria-label={i ? names[i] : 'Вид сбоку'}
                >
                  <Photo p={p} c={i} />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="buy">
          <p className="muted">{p.kind}</p>
          <h1>{p.name}</h1>
          <strong className="price">{money(p.price)}</strong>
          <div className="top">Цвет — {p.colors[c]}</div>
          <Colors p={p} c={c} set={(n) => set({ color: String(n) }, { replace: true })} />
          <div className="between top">
            <b>Размер {p.shoe ? 'EU' : ''}</b>
            <Link to="/sizes" className="textlink">
              Таблица размеров
            </Link>
          </div>
          <div className="sizes">
            {p.sizes.map((s) => (
              <button
                key={s}
                onClick={() => {
                  pick(s)
                  error('')
                }}
                disabled={!capacity(p.id, c, s)}
                aria-pressed={s === size}
              >
                {s}
              </button>
            ))}
          </div>
          {err && <p role="alert">{err}</p>}
          <button className="btn block blue" onClick={add}>
            Добавить в корзину <ArrowRight />
          </button>
          <Actions p={p} full />
          {p.shoe && db.compare.length > 0 && (
            <Link className="textlink" to="/compare">
              К сравнению ({db.compare.length})
            </Link>
          )}
          <h2 className="top">{p.shoe ? 'Для кого эта модель?' : 'О товаре'}</h2>
          <p>{p.description}</p>
          <details>
            <summary>Материалы и уход</summary>
            <p>
              {p.material}. {p.care}
            </p>
          </details>
          <details>
            <summary>Доставка и возврат</summary>
            <p>Курьером от 15 000 ₽ бесплатно, иначе 390 ₽. Самовывоз бесплатный.</p>
            <Link className="textlink" to="/delivery">
              Все условия
            </Link>
          </details>
        </div>
      </div>
      <section className="split tech">
        {p.shoe ? (
          <Diagram p={p} c={c} />
        ) : (
          <div className="crop tile">
            <Photo p={p} c={c} />
          </div>
        )}
        <div>
          <h2>Характеристики</h2>
          {Object.entries(spec(p)).map(([k, v]) => (
            <div className="fact" key={k}>
              <span>{k}</span>
              <b>{v}</b>
            </div>
          ))}
        </div>
      </section>
      {p.shoe && c === 0 && (
        <section className="buildDetail">
          <figure>
            <div className="tile surface">
              <Photo p={p} c={4} alt={'Рисунок подошвы ' + p.name} />
            </div>
            <figcaption>
              <span className="mono">01</span>
              <div>
                <h3>Сцепление</h3>
                <p>{p.shoe.tread}.</p>
              </div>
            </figcaption>
          </figure>
          <figure>
            <div className="tile mesh">
              <Photo p={p} c={5} alt={'Материал верха ' + p.name} />
            </div>
            <figcaption>
              <span className="mono">02</span>
              <div>
                <h3>Верх и амортизация</h3>
                <p>
                  {p.material}. {p.feature}.
                </p>
              </div>
            </figcaption>
          </figure>
        </section>
      )}
      <section>
        <Line
          title="Собери свой комплект."
          label="В конструктор"
          to={'/kit?with=' + p.id + '&color=' + c}
        />
        <Grid ids={p.shoe ? [6, 14, 23, 25] : [0, 1, 2, 5]} />
      </section>
      <section>
        <Line title="Похожие модели" />
        <Grid ids={p.related} />
      </section>
      {zoom > 0 && (
        <Modal wide title={p.name} close={() => setZoom(0)}>
          <button
            className="icon"
            aria-label={zoom === 1 ? 'Приблизить' : 'Отдалить'}
            onClick={() => setZoom(3 - zoom)}
          >
            {zoom === 1 ? <Plus /> : <Minus />}
          </button>
          <div className="zoom">
            <img width={zoom === 1 ? '100%' : '180%'} src={p.images[angle]} alt={p.name} />
          </div>
        </Modal>
      )}
    </div>
  )
}
