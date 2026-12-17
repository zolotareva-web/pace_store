import { useState, useRef } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowUpRight, ArrowLeft, ArrowRight } from 'lucide-react'
import { products, goals, sizes, apparel, pathFor } from './products'
import { Grid, Card, Line, Empty, Photo, Lanes } from './ui'
import { Diagram } from './catalog'
import { useShop } from './store'
const slides = [
  [
    'hero',
    'У КАЖДОГО',
    'СВОЙ ТЕМП',
    'Экипировка для твоей дистанции.',
    'От первой пробежки до марафона.',
    'Подобрать кроссовки',
    '/finder',
    'Двое бегунов на фоне ясного неба и городского моста',
  ],
  [
    'track',
    'НА ЛИНИИ',
    'СТАРТА',
    'Лёгкая обувь для быстрых отрезков',
    'и забегов на результат.',
    'Обувь для старта',
    '/catalog/shoes?kind=Для соревнований',
    'Бегун в ярких кроссовках на синей дорожке',
  ],
  [
    'trail',
    'ДАЛЬШЕ',
    'АСФАЛЬТА',
    'Для лесных троп, затяжных подъёмов',
    'и спусков по рыхлому грунту.',
    'Выбрать для трейла',
    '/catalog/shoes?goal=Трейлраннинг',
    'Бегун в горах на лесной тропе',
  ],
]
function Hero() {
  const [i, set] = useState(0),
    v = slides[i],
    start = useRef(0)
  return (
    <div
      className={'hero slide' + i}
      onTouchStart={(e) => (start.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        const d = start.current - e.changedTouches[0].clientX
        if (Math.abs(d) > 75) set((i + (d > 0 ? 1 : 2)) % 3)
      }}
      aria-label="Коллекции PACE"
    >
      <img
        key={i}
        className="backdrop"
        src={'/img/' + v[0] + '.webp'}
        srcSet={'/img/' + v[0] + '-s.webp 920w, /img/' + v[0] + '.webp 1774w'}
        sizes="100vw"
        fetchPriority="high"
        alt={v[7]}
      />
      <div className="heroText" key={v[1]} aria-live="polite">
        <h1>
          {v[1]}
          <br />
          {v[2]}
          <em>.</em>
        </h1>
        <p>
          {v[3]}
          <br />
          {v[4]}
        </p>
        <div className="row">
          <Link className="btn energy" to={v[6]}>
            {v[5]}
            <ArrowUpRight size={20} />
          </Link>
          <Link className="btn ghost" to="/catalog">
            Смотреть каталог
          </Link>
        </div>
      </div>
      <div className="heroFoot between">
        <div className="meter row mono">
          <span>0{i + 1}</span>
          <div>
            {slides.map((s, n) => (
              <button
                key={n}
                aria-label={s[1] + ' ' + s[2]}
                aria-current={i === n}
                onClick={() => set(n)}
              />
            ))}
          </div>
          03
        </div>
        <div className="row arrows">
          <button aria-label="Предыдущая коллекция" onClick={() => set((i + 2) % 3)}>
            <ArrowLeft />
          </button>
          <button aria-label="Следующая коллекция" onClick={() => set((i + 1) % 3)}>
            <ArrowRight />
          </button>
        </div>
      </div>
    </div>
  )
}
const distances = [
  'Первая пробежка',
  'Ежедневный бег',
  'Подготовка к 5 км',
  'Подготовка к 10 км',
  'Полумарафон',
  'Марафон',
  'Трейлраннинг',
]
const hints = [
  'Мягкая посадка и удобная шнуровка',
  'Проверенный маршрут в парке или по городу',
  'Лёгкая пара для коротких ускорений',
  'Для ровного темпа и финишного рывка',
  'Мягкая опора на 21,1 км',
  'Для долгих тренировок и главного старта',
  'Цепкий протектор для лесных троп',
]
function Goals() {
  const [i, set] = useState(0)
  return (
    <section className="split goals">
      <img
        className="goalpic"
        loading="lazy"
        src={'/img/' + ['river', 'club', 'foot', 'watch', 'hero', 'track', 'path'][i] + '.webp'}
        alt=""
      />
      <div>
        <h2>Найди свою дистанцию.</h2>
        {distances.map((d, n) => (
          <Link
            key={n}
            className="between destination"
            to={'/catalog/shoes?goal=' + goals[n === 6 ? 7 : n]}
            onFocus={() => set(n)}
            onMouseEnter={() => set(n)}
          >
            <div>
              <h3>{d}</h3>
              <span>{hints[n]}</span>
            </div>
            <ArrowUpRight />
          </Link>
        ))}
      </div>
    </section>
  )
}
export function Home() {
  return (
    <>
      <Hero />
      <div className="wrap">
        <section className="featured">
          <Line title="Кроссовки для твоего темпа." to="/catalog/shoes" label="Все кроссовки" />
          <Grid ids={[0, 2, 1, 4]} />
        </section>
        <Goals />
        <section className="feature">
          <Lanes />
          <div>
            <h2>
              Найди
              <br />
              свою пару.
            </h2>
            <p>Расскажи, как ты бегаешь, а мы подберём модели под твои цели и предпочтения.</p>
            <Link className="btn energy" to="/finder">
              Подобрать кроссовки
              <ArrowUpRight />
            </Link>
          </div>
          <img loading="lazy" src="/img/stride.webp" alt="Кроссовки на асфальте крупным планом" />
        </section>
        <section>
          <Line title="Всё для пробежки." to="/catalog" label="В каталог" />
          <Grid ids={[6, 13, 26, 23]} />
        </section>
        <section className="split homekit">
          <div className="flat">
            {[0, 6, 14, 22, 25].map((id) => (
              <Link key={id} to={pathFor(products[id])}>
                <Photo p={products[id]} />
              </Link>
            ))}
          </div>
          <div>
            <h2>Собери свой комплект.</h2>
            <p>От обуви до кепки. Выбери дистанцию, замени любую вещь и сразу узнай стоимость набора.</p>
            <Link className="btn" to="/kit">
              Собрать комплект
              <ArrowUpRight />
            </Link>
          </div>
        </section>
        <section className="split life">
          <div>
            <h2>
              Бег как
              <br />
              часть жизни.
            </h2>
            <p>
              Кто-то считает километры. Кто-то выходит на полчаса поболтать с другом. У каждого свой
              темп.
            </p>
            <Link className="more" to="/about">
              О PACE
              <ArrowUpRight />
            </Link>
          </div>
          <img loading="lazy" alt="Двое бегут вместе в парке" src="/img/club.webp" />
        </section>
        <section>
          <Line title="Журнал PACE." to="/journal" label="Все статьи" />
          <Stories list={[0, 1, 2]} />
        </section>
      </div>
    </>
  )
}
const stories = [
  {
    slug: 'first-pair',
    title: 'Как выбрать первые беговые кроссовки',
    img: 'lace',
    ids: [0, 5, 1],
    lead: 'Начни со знакомого маршрута. Представь выход из дома и первые десять минут пути. Что под ногами и как часто меняется покрытие?',
    parts: [
      [
        'Выбери главную поверхность',
        'Для тротуаров и ровных дорожек присмотрись к дорожной паре с относительно плоской подошвой. Если большую часть пути занимают рыхлый грунт и камни, сравни её с трейловой. Возьми на примерку обе, если маршрут проходит по разным покрытиям.',
      ],
      [
        'Примерь обе полупары',
        'Надень те носки, в которых собираешься бегать. Зашнуруй кроссовки от нижних отверстий к верхним и встань. Впереди оставь свободное место примерно с ширину большого пальца руки. Проверь обе стопы, ориентируйся на большую.',
      ],
      [
        'Проверь в движении',
        'Походи, сделай несколько шагов трусцой, если место позволяет. Пятка должна держаться, а пальцы — свободно двигаться. Если стопе тесно с боков, попробуй другую колодку. Не затягивай шнурки до дискомфорта.',
      ],
      [
        'Сравни две пары подряд',
        'Сразу после примерки запиши, где чувствуется давление, насколько легко сгибается носок и нравится ли тебе мягкость. Эти заметки помогут при следующем выборе больше, чем одно число на коробке.',
      ],
    ],
  },
  {
    slug: 'first-run',
    title: 'Что взять на первую пробежку',
    img: 'outfit',
    ids: [6, 14, 22, 27],
    lead: 'Для короткого круга рядом с домом хватит нескольких знакомых вещей. Подготовь их вечером и проверь карманы.',
    parts: [
      [
        'Начни с того, что уже есть',
        'Выбери футболку и шорты или тайтсы, в которых легко двигаться. Подними руки, присядь, сделай широкий шаг. Обрати внимание на швы и пояс. В прохладную погоду возьми лёгкую куртку, которую удобно снять.',
      ],
      [
        'Проверь мелочи',
        'Расправь носки, чтобы под пальцами не осталось складок. Завяжи шнурки и убери длинные концы. Если берёшь телефон, положи его в карман на молнии или в пояс. Попрыгай на месте и проверь, не болтаются ли ключи.',
      ],
      [
        'Продумай круг',
        'Уточни прогноз и посмотри, где можно сократить маршрут. Реши заранее, где будет вода или как возьмёшь её с собой. Для сумерек приготовь фонарь и заметные светоотражающие детали.',
      ],
      [
        'После возвращения',
        'Вынь всё из карманов и развесь вещи сушиться. Отметь, что оказалось лишним и чего не хватало. Так за несколько выходов соберётся твой личный список.',
      ],
    ],
  },
  {
    slug: 'surfaces',
    title: 'Асфальт и трейл. В чём разница?',
    img: 'trail',
    ids: [4, 0, 21],
    lead: 'Рассмотри две пары снизу. Даже без названия модели по рисунку протектора можно понять, для чего её задумали.',
    parts: [
      [
        'На ровной дороге',
        'На асфальте удобно широкое пятно контакта. У дорожных моделей резина часто распределена плоскими секциями. Промежутки между ними позволяют подошве сгибаться. Рассмотри, как расположены резиновые участки под носком и пяткой.',
      ],
      [
        'На лесной тропе',
        'Выступы на подошве цепляются за неровности и рыхлый грунт. Глубокие редкие выступы рассчитаны на мягкую поверхность, а более короткие и частые подходят для плотных троп. Для каменистых участков обрати внимание на защиту носка.',
      ],
      [
        'Когда маршрут смешанный',
        'Вспомни самый сложный участок. Километр плотной парковой дорожки отличается от километра мокрых корней. Для первого сравни универсальные пары, для второго начни с трейловых. Даже выраженный протектор не исключает скольжения.',
      ],
      [
        'Проверь фиксацию',
        'На примерке попробуй несколько шагов по наклонной поверхности, если она есть. Проверь, не съезжает ли стопа вперёд и хватает ли пальцам места на спуске.',
      ],
    ],
  },
  {
    slug: 'drop',
    title: 'Что такое перепад подошвы',
    img: 'foot',
    ids: [0, 2, 4],
    lead: 'Две пары могут выглядеть одинаково высокими, но ощущаться по-разному. Чтобы разобраться в цифрах, посмотри на подошву сбоку.',
    parts: [
      [
        'Посчитай разницу',
        'Возьмём модель PACE Flow 01. Под пяткой — 32 мм, под передней частью стопы — 24 мм. Если из первой величины вычесть вторую, получится перепад 8 мм.',
      ],
      [
        'Отдели высоту от перепада',
        'Представь вторую подошву толщиной 39 и 31 мм. Материала под стопой стало больше, а разница осталась прежней. Один перепад не расскажет, насколько мягко ощущается пена и как сгибается подошва.',
      ],
      [
        'Сравни с привычной обувью',
        'Проверь характеристики своей пары и запиши перепад. На примерке сравни несколько моделей, обрати внимание на положение пятки, форму носка и перекат при шаге. Цифра полезна как ориентир, универсального значения для всех нет.',
      ],
    ],
  },
]
function Stories({ list }: { list: number[] }) {
  return (
    <div className="stories">
      {list.map((i) => {
        const a = stories[i]
        return (
          <Link key={i} to={'/journal/' + a.slug}>
            <img loading="lazy" src={'/img/' + a.img + '.webp'} alt="" />
            <div className="between">
              <h3>{a.title}</h3>
              <ArrowUpRight />
            </div>
          </Link>
        )
      })}
    </div>
  )
}
export function Journal() {
  return (
    <div className="wrap page journal">
      <h1>Журнал PACE.</h1>
      <Stories list={[0, 1, 2, 3]} />
    </div>
  )
}
export function Article() {
  const { slug } = useParams(),
    a = stories.find((x) => x.slug === slug)
  if (!a) return <Empty title="Статья не найдена" to="/journal" label="В журнал" />
  return (
    <div className="wrap page">
      <article className="story">
        <Link className="more" to="/journal">
          <ArrowLeft /> Журнал PACE
        </Link>
        <h1>{a.title}</h1>
        <p>{a.lead}</p>
        <img alt="" src={'/img/' + a.img + '.webp'} />
        {a.parts.map(([title, text], i) => (
          <div key={title}>
            <h2>{title}</h2>
            <p>{text}</p>
            {slug === 'drop' && !i && <Diagram p={products[0]} />}
          </div>
        ))}
      </article>
      <section>
        <Line title="Из каталога" />
        <Grid ids={a.ids} />
      </section>
      <section>
        <Line title="Читай дальше" />
        <Stories list={stories.map((_, i) => i).filter((i) => stories[i] !== a)} />
      </section>
    </div>
  )
}
export function Info({ name }: { name: string }) {
  const size = name === 'sizes'
  return (
    <div className="wrap page narrow">
      {size ? (
        <>
          <h1>Таблица размеров</h1>
          <h2>Обувь</h2>
          <p>
            Измерь обе стопы стоя от пятки до самого длинного пальца. Найди ближайшую большую длину в
            сетке PACE. Это ориентир для примерки.
          </p>
          <div className="between">
            <b>Размер EU</b>
            <b>Длина стопы, см</b>
          </div>
          {sizes.map((s, i) => (
            <div className="between measure mono" key={s}>
              {s}
              <span>{(22.5 + i * 0.65).toLocaleString('ru-RU', { maximumFractionDigits: 1 })}</span>
            </div>
          ))}
          <h2 className="top">Одежда и аксессуары</h2>
          <p>
            Измерь обхват груди и талии в сантиметрах. Для жилета ориентируйся на грудь, для пояса — на
            талию. Размер носков соответствует диапазону обуви EU.
          </p>
          <div className="between">
            <b>Размер</b>
            <b>Грудь</b>
            <b>Талия</b>
          </div>
          {apparel.map((s, i) => (
            <div key={s} className="between mono measure">
              {s}
              <span>
                {78 + i * 6}–{83 + i * 6}
              </span>
              <span>
                {60 + i * 7}–{66 + i * 7}
              </span>
            </div>
          ))}
        </>
      ) : name === 'about' ? (
        <>
          <h1>Беги в своём темпе.</h1>
          <img className="brandpic" src="/img/river.webp" alt="Утренняя пробежка" />
          <p>
            PACE — независимая марка беговой экипировки. Здесь есть место и первому кругу вокруг дома, и
            подготовке к марафону.
          </p>
          <p>
            Мы разложили обувь по задачам и покрытиям. Попробуй подобрать пару под знакомый маршрут,
            сравни её с соседними моделями и собери комплект для пробежки.
          </p>
          <Link className="btn blue" to="/finder">
            Найди свою пару
          </Link>
        </>
      ) : (
        <>
          <h1>Доставка и возврат</h1>
          <h2>Курьер</h2>
          <p>
            При сумме товаров от 15 000 ₽ доставка бесплатная. Для меньшей суммы к заказу добавляется 390
            ₽.
          </p>
          <h2>Самовывоз</h2>
          <p>Бесплатный при любой сумме.</p>
          <h2>Возврат</h2>
          <p>
            Если размер не подошёл, сохрани упаковку и бирки. Для возврата подготовь номер заказа и
            название модели. Ты найдёшь их в личном кабинете.
          </p>
          <Link className="more" to="/account">
            В личный кабинет
          </Link>
        </>
      )}
    </div>
  )
}
export function System() {
  const { open, notice } = useShop()
  return (
    <div className="wrap page system">
      <h1>Система PACE</h1>
      <h2>У каждого свой темп.</h2>
      <p className="mono">Ёё Йй «Пример» — 14 990 ₽ · 8 мм</p>
      <div className="row tokens">
        {['#F8F8F4', '#E9EAE5', '#20211F', '#244CE8', '#DDF46A', '#FFFFFF'].map((c) => (
          <span key={c}>
            <i style={{ background: c }} />
            {c}
          </span>
        ))}
      </div>
      <div className="row tabs">
        <button className="btn" onClick={() => open('bag')}>
          Корзина
        </button>
        <button className="btn energy" onClick={() => notice('Комплект сохранён')}>
          Уведомление
        </button>
        <button className="btn blue" disabled>
          Нет в наличии
        </button>
      </div>
      <div className="split">
        <div>
          <Card id={2} />
        </div>
        <div>
          <label>
            Размер
            <input readOnly aria-invalid value="47" />
          </label>
          <p role="alert">Размер недоступен.</p>
          <div className="sizes">
            <button disabled>36</button>
            <button aria-pressed>37</button>
          </div>
          <details>
            <summary>Состояния компонентов</summary>
            <p>Наведи курсор или нажми клавишу табуляции, чтобы увидеть переходы.</p>
          </details>
          <Link className="more" to="/finder">
            Шаги подбора
          </Link>
          <br />
          <Link className="more" to="/catalog">
            Фильтры и сортировка
          </Link>
        </div>
      </div>
    </div>
  )
}
