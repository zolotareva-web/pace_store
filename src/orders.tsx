import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowRight, Plus, Minus, Trash2, Check } from 'lucide-react'
import { money, pathFor, capacity, products, sizes, apparel, goals, surfaces, skills } from './products'
import { sum, shipping, useShop } from './store'
import { type Item } from './finder'
import { scenarioName } from './tools'
import { Empty, Photo, Line, Select, Variants, Modal } from './ui'
function Totals({ items, fee }: { items: Item[]; fee: number }) {
  return (
    <div className="totals">
      <div className="between">
        Товары<b>{money(sum(items))}</b>
      </div>
      <div className="between">
        Доставка<b>{fee ? money(fee) : 'Бесплатно'}</b>
      </div>
      <div className="between">
        <h2>Итого</h2>
        <h2>{money(sum(items) + fee)}</h2>
      </div>
    </div>
  )
}
function Row({ it, index }: { it: Item; index?: number }) {
  const { basket } = useShop(),
    p = products[it.id],
    [v, set] = useState(it),
    [edit, toggle] = useState(false),
    [error, say] = useState('')
  function update(t: Item) {
    if (basket([t], index)) {
      say('')
      toggle(false)
    } else say('Проверь, сколько вещей этого размера уже в корзине.')
  }
  return (
    <div className="orderRow">
      <div className="row">
        <Link className="basketpic tile" to={pathFor(p, it.color)}>
          <Photo p={p} c={it.color} />
        </Link>
        <div className="grow">
          <div className="between">
            <b>{p.name}</b>
            {index !== undefined && (
              <button
                aria-label={'Удалить ' + p.name}
                className="icon"
                onClick={() => basket([], index)}
              >
                <Trash2 size={19} />
              </button>
            )}
          </div>
          <small>
            {p.colors[it.color]} · {it.size}
            {p.shoe ? ' EU' : ''}
          </small>
          <div>
            {money(p.price)} × {it.qty}
          </div>
          {index !== undefined && (
            <button
              className="textlink"
              onClick={() => {
                set(it)
                toggle(!edit)
                say('')
              }}
            >
              {edit ? 'Отменить' : 'Изменить вариант'}
            </button>
          )}
        </div>
      </div>
      {edit && (
        <>
          <Variants item={v} on={(t) => set({ ...t, qty: it.qty })} />
          <button className="btn" disabled={!v.size} onClick={() => update(v)}>
            Применить
          </button>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      {index !== undefined && (
        <div className="between qty">
          <div className="row">
            <button
              className="icon"
              disabled={it.qty < 2}
              onClick={() => update({ ...it, qty: it.qty - 1 })}
              aria-label="Уменьшить количество"
            >
              <Minus size={17} />
            </button>
            {it.qty}
            <button
              className="icon"
              disabled={it.qty >= capacity(it.id, it.color, it.size)}
              onClick={() => update({ ...it, qty: it.qty + 1 })}
              aria-label="Увеличить количество"
            >
              <Plus size={17} />
            </button>
          </div>
          <b>{money(p.price * it.qty)}</b>
        </div>
      )}
    </div>
  )
}
export function Cart({ drawer = false }: { drawer?: boolean }) {
  const {
    db: { cart },
    open,
  } = useShop()
  if (!cart.length) return <Empty title="В корзине пусто" sub="Сначала выбери модель и размер." />
  return (
    <div className={drawer ? 'drawerCart' : 'split'}>
      <div>
        {cart.map((it, i) => (
          <Row key={JSON.stringify(it)} it={it} index={i} />
        ))}
      </div>
      <div className="summary">
        <Totals items={cart} fee={shipping(sum(cart))} />
        <p className="muted">Указана стоимость курьера. Самовывоз — бесплатно.</p>
        <Link to="/checkout" className="btn blue block" onClick={() => open('')}>
          Оформить заказ
          <ArrowRight />
        </Link>
        {drawer && (
          <Link className="more" to="/cart" onClick={() => open('')}>
            Открыть корзину
          </Link>
        )}
      </div>
    </div>
  )
}
const methods = ['Курьер', 'Самовывоз']
const labels = {
  name: 'Имя',
  email: 'Электронная почта',
  phone: 'Телефон',
  city: 'Город',
  address: 'Улица, дом и квартира',
}
const sample = {
  name: 'Саша',
  email: 'pace@example.test',
  phone: '+7 000 000-00-00',
  city: 'Примерск',
  address: 'Учебный проспект, 10',
}
type Field = keyof typeof labels
export function Checkout() {
  const { db, patch } = useShop(),
    items = db.cart,
    go = useNavigate()
  const [method, set] = useState(methods[0]),
    [form, fill] = useState({ name: '', phone: '', email: '', city: '', address: '' }),
    [tried, validate] = useState(false)
  const pickup = methods[1] === method,
    fee = pickup ? 0 : shipping(sum(items))
  const keys = (Object.keys(labels) as Field[]).filter((k) => !pickup || k !== 'address')
  function issue(k: Field) {
    const val = form[k].trim()
    if (k === 'email' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(val)) return 'Проверь адрес почты.'
    if (k === 'phone' && (!/^[+()\d\s-]+$/.test(val) || !/^\d{10,11}$/.test(val.replace(/\D/g, ''))))
      return 'Укажи 10 или 11 цифр.'
    if (val.length < 2) return 'Заполни поле «' + labels[k] + '».'
  }
  function finish() {
    validate(true)
    const missing = keys.find((k) => issue(k))
    if (missing) {
      document.getElementById(missing)?.focus()
      return
    }
    if (items.some((i) => i.qty > capacity(i.id, i.color, i.size))) {
      go('/cart')
      return
    }
    const code = 'P-' + Date.now().toString().slice(-9)
    patch({
      orders: [
        { code, items, method, shipping: fee, date: new Date().toLocaleDateString('ru-RU') },
        ...db.orders,
      ],
      cart: [],
    })
    go('/order/' + code, { replace: true })
  }
  if (!items.length) return <Empty title="Корзина пуста" />
  return (
    <div className="wrap page">
      <h1>Оформление заказа</h1>
      <form
        autoComplete="off"
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          finish()
        }}
        className="split checkout"
      >
        <div>
          <button type="button" className="btn outline" onClick={() => fill(sample)}>
            Заполнить примером
          </button>
          <h2 className="top">Контакты</h2>
          {keys.map((k) => (
            <div key={k}>
              {k === 'city' && (
                <>
                  <h2 className="top">Доставка</h2>
                  <Select label="Способ получения" values={methods} value={method} set={set} />
                  {pickup && <p>Пункт выдачи № 1 · бесплатно</p>}
                </>
              )}
              <label>
                {labels[k]}
                <input
                  id={k}
                  required
                  aria-invalid={tried && !!issue(k)}
                  type={k === 'email' ? 'email' : k === 'phone' ? 'tel' : 'text'}
                  value={form[k]}
                  onChange={(e) => fill({ ...form, [k]: e.target.value })}
                />
              </label>
              {tried && issue(k) && <small role="alert">{issue(k)}</small>}
            </div>
          ))}
          <h2 className="top">Оплата</h2>
          <p>Без предоплаты</p>
        </div>
        <div className="summary">
          <h2>Твой заказ</h2>
          {items.map((it, i) => (
            <Row it={it} key={i} />
          ))}
          <Totals items={items} fee={fee} />
          <button className="btn blue block">Сохранить заказ</button>
          <Link className="more" to="/cart">
            Изменить корзину
          </Link>
        </div>
      </form>
    </div>
  )
}
export function Receipt() {
  const { db } = useShop(),
    code = useParams().code,
    o = db.orders.find((x) => x.code === code)
  if (!o) return <Empty title="Заказ не найден на этом устройстве" />
  return (
    <div className="wrap page narrow">
      <Check size={42} color="var(--success)" />
      <h1>Заказ сохранён</h1>
      <p>№ {o.code}</p>
      <h3>
        {o.date} · {o.method}
      </h3>
      {o.items.map((it, i) => (
        <Row it={it} key={i} />
      ))}
      <Totals items={o.items} fee={o.shipping} />
      <Link className="btn" to="/account">
        Мои заказы
      </Link>
    </div>
  )
}
export function Profile() {
  const { db, patch, notice } = useShop(),
    [d, set] = useState(db.profile)
  return (
    <div className="wrap page narrow">
      <h1>Беговой профиль</h1>
      <p>Заполни памятку для следующего выбора. Ответы в подборе кроссовок хранятся отдельно.</p>
      {[goals, skills, surfaces, sizes, apparel].map((v, i) => {
        const label = ['Цель', 'Опыт', 'Покрытие', 'Размер обуви EU', 'Размер одежды'][i]
        return (
          <Select
            key={label}
            label={label}
            values={['', ...v]}
            value={d[label] || ''}
            set={(s) => set({ ...d, [label]: s })}
          />
        )
      })}
      <button
        className="btn blue top"
        onClick={() => {
          patch({ profile: d })
          notice('Профиль сохранён')
        }}
      >
        Сохранить профиль
      </button>{' '}
      <Link className="more" to="/account">
        В кабинет
      </Link>
    </div>
  )
}
export function Account() {
  const { db, patch, reset } = useShop(),
    [confirm, ask] = useState(false)
  return (
    <div className="page wrap">
      <h1>Личный кабинет</h1>
      <div className="split">
        <div>
          <Line title="Мои размеры" to="/profile" label="Беговой профиль" />
          {Object.values(db.profile).some(Boolean) ? (
            Object.entries(db.profile)
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <p key={k}>
                  {k} — {v}
                </p>
              ))
          ) : (
            <p>Добавь размер обуви и одежды в профиль.</p>
          )}
          <Link className="suggest" to="/wishlist">
            Избранное ({db.fav.length})<ArrowRight />
          </Link>
          <Link className="suggest" to={db.answers.done ? '/finder/results' : '/finder'}>
            {db.answers.done ? 'Результаты подбора' : 'Подбор кроссовок'}
            <ArrowRight />
          </Link>
          <Link className="suggest" to="/compare">
            Сравнение ({db.compare.length})<ArrowRight />
          </Link>
        </div>
        <div>
          <h2>Мои заказы</h2>
          {db.orders.length ? (
            db.orders.map((o) => (
              <Link className="suggest" key={o.code} to={'/order/' + o.code}>
                № {o.code} · {o.date} · {money(sum(o.items) + o.shipping)}
                <ArrowRight />
              </Link>
            ))
          ) : (
            <p>Здесь появятся твои заказы.</p>
          )}
          <h2 className="top">Сохранённые комплекты</h2>
          {db.kits.map((k, i) => (
            <div key={i} className="between">
              <Link className="more" to={'/kit?saved=' + i}>
                {scenarioName(k.scenario)} ·{' '}
                {money(sum(k.parts.filter((_, idx) => !k.off.includes(idx))))}
              </Link>
              <button
                className="icon"
                aria-label="Удалить комплект"
                onClick={() => patch({ kits: db.kits.filter((_, j) => j !== i) })}
              >
                <Trash2 />
              </button>
            </div>
          ))}
          <Link className="more" to="/kit">
            Собрать комплект
            <ArrowRight />
          </Link>
        </div>
      </div>
      <button className="textlink top" onClick={() => ask(true)}>
        Очистить данные
      </button>
      {confirm && (
        <Modal title="Очистить личный кабинет?" close={() => ask(false)}>
          <p>Будут удалены заказы, комплекты, профиль, ответы, избранное, сравнение и корзина PACE.</p>
          <button
            className="btn"
            onClick={() => {
              reset()
              ask(false)
            }}
          >
            Удалить данные
          </button>{' '}
          <button className="textlink" onClick={() => ask(false)}>
            Отмена
          </button>
        </Modal>
      )}
    </div>
  )
}
