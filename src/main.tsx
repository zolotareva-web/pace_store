import { createRoot } from 'react-dom/client'
import { Component, useState, useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import {
  BrowserRouter,
  Link,
  NavLink,
  Routes,
  Route,
  useLocation,
  useNavigate,
  useNavigationType,
} from 'react-router-dom'
import {
  Heart,
  UserRound,
  Search,
  ShoppingBag,
  Menu,
  ChartNoAxesColumn,
  ArrowUpRight,
  ArrowRight,
} from 'lucide-react'
import { Provider, useShop } from './store'
import { Empty, Modal, Photo } from './ui'
import { pathFor, money } from './products'
import { Home, Info, Article, Journal, System } from './editorial'
import { Catalog, ProductPage, Wishlist, search } from './catalog'
import { Finder, Results, Compare, Builder } from './tools'
import { Cart, Checkout, Receipt, Account, Profile } from './orders'
import './fonts.css'
import './base.css'
import './shop.css'
import './responsive.css'
const links = [
  ['Кроссовки', '/catalog/shoes'],
  ['Одежда', '/catalog/wear'],
  ['Аксессуары', '/catalog/gear'],
  ['Подбор обуви', '/finder'],
  ['Журнал', '/journal'],
]
const more = [
  ['Весь каталог', '/catalog'],
  ['Сравнение', '/compare'],
  ['Собрать комплект', '/kit'],
  ['Избранное', '/wishlist'],
  ['Личный кабинет', '/account'],
]
const help = [
  ['О бренде', '/about'],
  ['Доставка и возврат', '/delivery'],
  ['Таблица размеров', '/sizes'],
  ['Беговой профиль', '/profile'],
]
function nav(list: string[][]) {
  return list.map(([name, url]) => (
    <NavLink key={url} to={url}>
      {name}
    </NavLink>
  ))
}
function Logo() {
  return (
    <Link to="/" className="logo" aria-label="PACE — главная">
      <img src="/pace.svg" width="115" height="28" alt="PACE" />
    </Link>
  )
}
function SearchBox() {
  const [q, set] = useState(''),
    go = useNavigate(),
    matches = search(q).slice(0, 5)
  return (
    <>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault()
          go('/search?q=' + encodeURIComponent(q.trim()))
        }}
      >
        <input
          autoFocus
          type="search"
          aria-label="Поиск по магазину"
          placeholder="Модель или назначение"
          value={q}
          onChange={(e) => set(e.target.value)}
        />
        <button className="btn" aria-label="Найти">
          <ArrowRight />
        </button>
      </form>
      <h3 className="top">{q ? 'Подсказки' : 'Попробуй найти'}</h3>
      {q ? (
        matches.length ? (
          matches.map((p) => (
            <Link className="suggest" key={p.id} to={pathFor(p)}>
              <Photo p={p} />
              <b>{p.name}</b>
              {money(p.price)}
            </Link>
          ))
        ) : (
          <p>Совпадений нет. Попробуй «асфальт» или «кепки».</p>
        )
      ) : (
        ['Для ежедневного бега', 'Трейлраннинг', 'Шорты', 'Носки'].map((n) => (
          <Link className="suggest" key={n} to={'/search?q=' + n}>
            {n}
            <ArrowUpRight />
          </Link>
        ))
      )}
    </>
  )
}
function Header() {
  const { db, panel, open, message } = useShop(),
    count = db.cart.reduce((n, x) => n + x.qty, 0)
  const close = () => open('')
  return (
    <>
      <a href="#main" className="skip">
        Перейти к содержанию
      </a>
      <header>
        <button className="icon mobile" aria-label="Меню" onClick={() => open('menu')}>
          <Menu />
        </button>
        <Logo />
        <nav aria-label="Разделы">{nav(links)}</nav>
        <div className="utilities row">
          <button className="icon" aria-label="Поиск" onClick={() => open('search')}>
            <Search />
          </button>
          {!!db.compare.length && (
            <Link className="icon" aria-label={'Сравнение, ' + db.compare.length} to="/compare">
              <ChartNoAxesColumn />
              <sup>{db.compare.length}</sup>
            </Link>
          )}
          <Link
            className="icon favNav"
            aria-label={db.fav.length ? 'Избранное, ' + db.fav.length : 'Избранное'}
            to="/wishlist"
          >
            <Heart />
            {!!db.fav.length && <sup>{db.fav.length}</sup>}
          </Link>
          <Link className="icon accountNav" aria-label="Личный кабинет" to="/account">
            <UserRound />
          </Link>
          <button className="icon" aria-label={'Корзина, ' + count} onClick={() => open('bag')}>
            <ShoppingBag />
            <sup>{count}</sup>
          </button>
        </div>
      </header>
      {panel && (
        <Modal close={close} title={{ menu: 'Меню', search: 'Поиск', bag: 'Корзина' }[panel]}>
          {panel === 'menu' ? (
            <nav className="menulist">{nav([...links, ...more, ...help])}</nav>
          ) : panel === 'search' ? (
            <SearchBox />
          ) : (
            <Cart drawer />
          )}
        </Modal>
      )}
      <div role="status" className={message ? 'toast' : ''}>
        {message}
      </div>
    </>
  )
}
const positions = new Map<string, number>()
function App() {
  const { open } = useShop(),
    loc = useLocation(),
    type = useNavigationType(),
    last = useRef('')
  useLayoutEffect(() => {
    open('')
    if (loc.pathname !== last.current || type === 'POP') {
      const el = document.querySelector('main')!
      el.focus({ preventScroll: true })
      window.scrollTo(0, type === 'POP' ? positions.get(loc.key) || 0 : 0)
    }
    last.current = loc.pathname
    document.title =
      (document.querySelector('h1')?.innerText.replaceAll('\n', ' ') || 'Экипировка для бега') +
      ' — PACE'
    return () => {
      positions.set(loc.key, scrollY)
    }
  }, [loc.key])
  useEffect(() => {
    history.scrollRestoration = 'manual'
  }, [])
  return (
    <>
      <Header />
      <main id="main" tabIndex={-1} key={loc.pathname}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="catalog/:category?" element={<Catalog />} />
          <Route path="search" element={<Catalog />} />
          <Route path="product/:slug" element={<ProductPage />} />
          <Route path="wishlist" element={<Wishlist />} />
          <Route path="finder" element={<Finder />} />
          <Route path="finder/results" element={<Results />} />
          <Route path="compare" element={<Compare />} />
          <Route path="kit" element={<Builder />} />
          <Route
            path="cart"
            element={
              <div className="wrap page">
                <h1>Корзина</h1>
                <Cart />
              </div>
            }
          />
          <Route path="checkout" element={<Checkout />} />
          <Route path="order/:code" element={<Receipt />} />
          <Route path="account" element={<Account />} />
          <Route path="profile" element={<Profile />} />
          <Route path="journal" element={<Journal />} />
          <Route path="journal/:slug" element={<Article />} />
          {['about', 'delivery', 'sizes'].map((name) => (
            <Route key={name} path={name} element={<Info name={name} />} />
          ))}
          <Route path="design-system" element={<System />} />
          <Route path="*" element={<Empty title="Страница не найдена" />} />
        </Routes>
      </main>
      <footer className="wrap">
        <div>
          <Logo />
          <p>У каждого свой темп.</p>
        </div>
        <div>{nav(links)}</div>
        <div>{nav(more)}</div>
        <div>{nav(help)}</div>
        <small>© PACE · Экипировка для бега</small>
      </footer>
    </>
  )
}
class Boundary extends Component<{ children: ReactNode }> {
  state = { error: false }
  static getDerivedStateFromError() {
    return { error: true }
  }
  render() {
    return this.state.error ? (
      <div className="empty">
        <h1>Не удалось открыть страницу</h1>
        <button className="btn" onClick={() => location.assign('/')}>
          На главную
        </button>
        <button
          className="more"
          onClick={() => {
            localStorage.removeItem('pace.demo.v1')
            location.assign('/')
          }}
        >
          Очистить данные
        </button>
      </div>
    ) : (
      this.props.children
    )
  }
}
createRoot(document.getElementById('root')!).render(
  <Boundary>
    <BrowserRouter>
      <Provider>
        <App />
      </Provider>
    </BrowserRouter>
  </Boundary>,
)
