import { useState, useRef, useEffect } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, ArrowLeft, Check, X, Plus, RefreshCw } from 'lucide-react'
import {
  goals,
  surfaces,
  sizes,
  prefs,
  skills,
  ranges,
  products,
  footwear,
  pathFor,
  money,
  spec,
  targetColor,
  capacity,
} from './products'
import { rank, blank, choice, type Answers, type Item } from './finder'
import { useShop, sum, type Kit } from './store'
import { Photo, Empty, Card, Variants, Line, Select, Modal } from './ui'
const questions = [
  'Для чего ты бегаешь?',
  'Как давно ты бегаешь?',
  'Где ты обычно бегаешь?',
  'Что для тебя важнее?',
  'Какой размер обуви ты носишь?',
  'На какой бюджет рассчитываешь?',
]
const options = [
  goals,
  skills,
  surfaces,
  prefs,
  sizes,
  ranges.map((r) => (isFinite(r) ? 'До ' + money(r) : 'Без ограничений')),
]
const fields = ['goal', 'level', 'surface', 'likes', 'size', 'budget'] as const
export function Finder() {
  const {
      db: { answers: a },
      patch,
    } = useShop(),
    go = useNavigate(),
    [err, msg] = useState(false),
    title = useRef<HTMLHeadingElement>(null)
  const step = a.step,
    k = fields[step],
    val = a[k]
  function update(part: Partial<Answers>) {
    patch({ answers: { ...a, ...part, done: false } })
    msg(false)
  }
  useEffect(() => {
    title.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [step])
  function next(skip = false) {
    if (!skip && (val === -1 || val === '' || (Array.isArray(val) && !val.length))) return msg(true)
    if (step < 5) update({ ...(skip ? { size: '' } : {}), step: step + 1 })
    else {
      patch({ answers: { ...a, done: true } })
      go('/finder/results')
    }
  }
  return (
    <div className="finder">
      <div className="formstep">
        <div className="between">
          <b>Найди свою пару.</b>
          <button className="textlink" onClick={() => update(blank)}>
            Начать заново
          </button>
        </div>
        <div className="progress" aria-label={'Шаг ' + (step + 1) + ' из 6'}>
          {questions.map((v, i) => (
            <button
              title={v}
              key={v}
              aria-label={'Шаг ' + (i + 1)}
              disabled={i > step}
              aria-current={i === step ? 'step' : undefined}
              onClick={() => update({ step: i })}
            />
          ))}
        </div>
        <span className="mono">ШАГ 0{step + 1} / 06</span>
        <h1 ref={title} tabIndex={-1}>
          {questions[step]}
        </h1>
        {k === 'likes' && <p>Можно выбрать несколько вариантов.</p>}
        {k === 'size' && <p>Европейский размер (EU). Если сомневаешься, пропусти шаг.</p>}
        <div className={'options ' + (k === 'size' ? 'optSize' : '')} key={k}>
          {options[step].map((n, i) => {
            const active = k === 'likes' ? a.likes.includes(i) : k === 'size' ? a.size === n : a[k] === i
            return (
              <button
                aria-pressed={active}
                key={n}
                onClick={() =>
                  update({
                    [k]:
                      k === 'likes'
                        ? active
                          ? a.likes.filter((x) => x !== i)
                          : [...a.likes, i]
                        : k === 'size'
                          ? n
                          : i,
                  })
                }
              >
                {n}
                {active && k !== 'size' && <Check size={18} />}
              </button>
            )
          })}
        </div>
        {err && <p role="alert">Выбери вариант, чтобы продолжить.</p>}
        <div className="between stepFoot">
          {step > 0 && (
            <button className="row" onClick={() => update({ step: step - 1 })}>
              <ArrowLeft />
              Назад
            </button>
          )}
          {step === 4 && (
            <button className="textlink" onClick={() => next(true)}>
              Пропустить
            </button>
          )}
          <button className="btn blue" onClick={() => next()}>
            {step === 5 ? 'Показать результат' : 'Далее'}
            <ArrowRight />
          </button>
        </div>
        {a.done && (
          <Link to="/finder/results" className="more">
            К последнему результату
          </Link>
        )}
      </div>
      <img
        className="finderpic"
        src={'/img/' + ['lace', 'watch', 'path', 'foot', 'stride', 'club'][step] + '.webp'}
        alt=""
      />
    </div>
  )
}
export function Results() {
  const {
      db: { answers: a },
      patch,
    } = useShop(),
    go = useNavigate()
  if (!a.done) return <Empty title="Заверши подбор кроссовок" to="/finder" label="Перейти к вопросам" />
  const { matches, issue } = rank(a),
    top = matches[0],
    p = top?.p
  function change(i: number) {
    patch({ answers: { ...a, step: i } })
    go('/finder')
  }
  return (
    <div className="page wrap">
      <div className="between line">
        <h1>{p ? 'Твой вариант' : 'Точного совпадения нет'}</h1>
        <button className="textlink" onClick={() => change(0)}>
          Изменить ответы
        </button>
      </div>
      <div className="row tags">
        {fields.map((k, i) => (
          <button onClick={() => change(i)} key={k}>
            {k === 'size'
              ? a.size
                ? a.size + ' EU'
                : 'Любой размер'
              : k === 'likes'
                ? a.likes.map((x) => prefs[x]).join(', ')
                : options[i][a[k]]}
          </button>
        ))}
      </div>
      {p ? (
        <>
          <div className="split result">
            <Link className="tile" to={pathFor(p, targetColor(p, a.size))}>
              <Photo p={p} c={targetColor(p, a.size)} high />
            </Link>
            <div>
              <h2>{p.name}</h2>
              <p>
                {money(p.price)} · В наличии{' '}
                {a.size && '— ' + a.size + ' EU, ' + p.colors[targetColor(p, a.size)].toLowerCase()}
              </p>
              <h3>Почему мы рекомендуем эту модель</h3>
              {top.reasons.map((t) => (
                <p key={t}>{t}</p>
              ))}
              <p className="mono">
                {p.shoe!.weight} г (42 EU) · Перепад {p.shoe!.drop} мм
              </p>
              <div className="row stack">
                <Link className="btn blue" to={pathFor(p, targetColor(p, a.size))}>
                  Подробнее о модели
                </Link>
                <button
                  className="btn outline"
                  onClick={() => {
                    patch({ compare: matches.slice(0, 3).map((x) => x.p.id) })
                    go('/compare?size=' + a.size)
                  }}
                >
                  Сравнить модели
                </button>
              </div>
            </div>
          </div>
          {matches.length > 1 && (
            <section>
              <Line title="Другие подходящие модели" />
              <div className="grid">
                {matches.slice(1).map(({ p }) => (
                  <Card id={p.id} color={targetColor(p, a.size)} key={p.id} />
                ))}
              </div>
            </section>
          )}
        </>
      ) : (
        <div className="empty">
          <p>{issue}</p>
          <button
            className="btn"
            onClick={() => change(issue.startsWith('В ') ? 5 : issue.startsWith('Для этого') ? 4 : 2)}
          >
            Уточнить условия
          </button>
        </div>
      )}
      <p className="muted top">
        Подбор учитывает твои ответы и характеристики моделей PACE. Он не заменяет примерку или
        консультацию врача.
      </p>
    </div>
  )
}
function CompareItem({ id }: { id: number }) {
  const { basket, toggle } = useShop(),
    p = products[id],
    [u] = useSearchParams(),
    [it, set] = useState(choice(p, targetColor(p, u.get('size') || '')))
  return (
    <div className="compareItem">
      <button
        className="icon remove"
        aria-label={'Убрать ' + p.name}
        onClick={() => toggle('compare', id)}
      >
        <X />
      </button>
      <Link to={pathFor(p, it.color)}>
        <div className="tile">
          <Photo p={p} c={it.color} />
        </div>
        <b>{p.name}</b>
      </Link>
      <Variants item={it} on={set} />
      <button className="btn block" disabled={!it.size} onClick={() => basket([it])}>
        В корзину
      </button>
    </div>
  )
}
export function Compare() {
  const {
      db: { compare: ids },
      toggle,
    } = useShop(),
    [diff, set] = useState(false),
    [show, pop] = useState(false)
  const rows = ids.map((id) => {
    const p = products[id]
    return {
      Цена: money(p.price),
      ...spec(p),
      'Размеры EU': p.sizes.filter((s) => p.colors.some((_, i) => capacity(id, i, s))).join(', '),
    } as Record<string, string>
  })
  return (
    <div className="wrap page">
      <h1>Сравнение моделей</h1>
      <div className="between line">
        <label className="check">
          <input type="checkbox" checked={diff} onChange={() => set(!diff)} />
          Только различия
        </label>
        <button className="btn" disabled={ids.length === 3} onClick={() => pop(true)}>
          <Plus />
          Добавить модель
        </button>
      </div>
      {!ids.length ? (
        <p>Выбери до трёх пар, чтобы сравнить их характеристики.</p>
      ) : (
        <div className={'comparison cols' + ids.length}>
          <div className="compareRow">
            {ids.map((id) => (
              <CompareItem key={id} id={id} />
            ))}
          </div>
          {Object.keys(rows[0]).map((k) =>
            diff && rows.length > 1 && rows.every((r) => r[k] === rows[0][k]) ? null : (
              <div key={k} className="dataRow">
                <h3>{k}</h3>
                <div className="compareRow">
                  {rows.map((r, i) => (
                    <span key={i}>{r[k]}</span>
                  ))}
                </div>
              </div>
            ),
          )}
        </div>
      )}
      {show && (
        <Modal title="Добавить модель" close={() => pop(false)}>
          {footwear
            .filter((p) => !ids.includes(p.id))
            .map((p) => (
              <button
                className="suggest"
                key={p.id}
                onClick={() => {
                  toggle('compare', p.id)
                  pop(false)
                }}
              >
                <Photo p={p} />
                {p.name}
                <Plus />
              </button>
            ))}
        </Modal>
      )}
    </div>
  )
}
const scenarios = [
  'Первая пробежка',
  'Ежедневные тренировки',
  'Забег на 10 км',
  'Полумарафон',
  'Марафон',
  'Трейловый забег',
]
const sets = [
  [0, 6, 14, 22, 25, 27, 29],
  [5, 7, 17, 23, 26, 27, 29],
  [2, 10, 13, 22, 25, 27, 29],
  [1, 11, 16, 23, 25, 27, 29],
  [3, 12, 13, 23, 26, 27, 29],
  [4, 8, 15, 24, 25, 27, 28],
]
const slots = [
  [0, 1, 2, 3, 4, 5],
  [6, 7, 8, 9, 10, 11, 12],
  [13, 14, 15, 16, 17, 18],
  [22, 23, 24],
  [25, 26],
  [27],
  [28, 29],
  [19, 20, 21],
]
const slotNames = [
  'Кроссовки',
  'Футболка или майка',
  'Шорты или тайтсы',
  'Носки',
  'Кепка',
  'Беговой пояс',
  'Вода в пути',
  'Куртка',
]
export const scenarioName = (i: number) => scenarios[i]
function create(scenario: number): Kit {
  return {
    scenario,
    parts: [...sets[scenario], 19].map((id) => choice(products[id])),
    off: scenario === 0 ? [4, 5, 6, 7] : scenario < 3 ? [5, 6, 7] : [7],
  }
}
export function Builder() {
  const { basket, db, patch, notice } = useShop(),
    [u] = useSearchParams()
  const [kit, set] = useState<Kit>(() => {
    const from = Number(u.get('saved')),
      id = Number(u.get('with'))
    if (u.has('saved') && db.kits[from]) return db.kits[from]
    const k = create(id === 4 ? 5 : 0)
    if (u.has('with') && products[id]) {
      const i = slots.findIndex((row) => row.includes(id))
      k.parts[i] = choice(products[id], u.get('color') === '1' ? 1 : 0)
      k.off = k.off.filter((x) => x !== i)
    }
    return k
  })
  const [editing, edit] = useState(-1),
    [error, flag] = useState(false)
  const active = kit.parts.filter((_, i) => !kit.off.includes(i)),
    missing = active.filter((it) => !it.size)
  function change(i: number, it: Item) {
    set({ ...kit, parts: kit.parts.map((v, j) => (j === i ? it : v)) })
    edit(-1)
  }
  return (
    <div className="wrap page">
      <h1>Собери свой комплект.</h1>
      <div className="row tabs">
        {scenarios.map((v, i) => (
          <button
            key={v}
            aria-pressed={kit.scenario === i}
            onClick={() => {
              set(create(i))
              flag(false)
            }}
          >
            {v}
          </button>
        ))}
      </div>
      <div className="split kit">
        <div className="kitSummary" id="selection">
          <div className="flat">
            {active.map((it) => (
              <a href={'#slot' + it.id} key={it.id}>
                <Photo p={products[it.id]} c={it.color} />
              </a>
            ))}
          </div>
          <div className="between line">
            <h2 aria-live="polite">{sum(active).toLocaleString('ru-RU')} ₽</h2>
            <span>Вещей в комплекте — {active.length}</span>
          </div>
          <div className="row stack">
            <button
              className="btn blue"
              onClick={() => {
                if (missing.length) {
                  flag(true)
                  document.getElementById('slot' + missing[0].id)?.scrollIntoView({ block: 'center' })
                  return
                }
                basket(active)
              }}
            >
              Всё в корзину
            </button>
            <button
              className="btn outline"
              onClick={() => {
                patch({
                  kits: [kit, ...db.kits.filter((k) => JSON.stringify(k) !== JSON.stringify(kit))],
                })
                notice('Комплект сохранён в личном кабинете')
              }}
            >
              Сохранить комплект
            </button>
          </div>
          <p className="muted">Проверь состав и выбери размеры. При смене сценария состав обновится.</p>
        </div>
        <div>
          {kit.parts.map((it, i) => {
            const p = products[it.id],
              off = kit.off.includes(i)
            return (
              <div className="kitItem" key={i} id={'slot' + it.id}>
                <div className="between">
                  <h3>{slotNames[i]}</h3>
                  {i >= 3 && (
                    <button
                      className="textlink"
                      onClick={() =>
                        set({ ...kit, off: off ? kit.off.filter((k) => k !== i) : [...kit.off, i] })
                      }
                    >
                      {off ? 'Добавить за ' + money(p.price) : 'Убрать'}
                    </button>
                  )}
                </div>
                {!off && (
                  <>
                    <div className="row">
                      <Link className="kitlink" to={pathFor(p, it.color)}>
                        <Photo p={p} c={it.color} />
                      </Link>
                      <div>
                        <b>
                          {p.name} · {money(p.price)}
                        </b>
                        {slots[i].length > 1 && (
                          <button className="row textlink" onClick={() => edit(i)}>
                            <RefreshCw size={15} />
                            Заменить
                          </button>
                        )}
                      </div>
                    </div>
                    <Variants item={it} on={(v) => change(i, v)} />
                    {error && !it.size && <p role="alert">Выбери размер для {p.name}</p>}
                  </>
                )}
              </div>
            )
          })}
          <a className="btn mobile kitReturn" href="#selection">
            К комплекту · {money(sum(active))}
          </a>
        </div>
      </div>
      {editing >= 0 && (
        <Modal title={slotNames[editing]} close={() => edit(-1)}>
          {slots[editing]
            .filter((id) => id !== kit.parts[editing].id)
            .map((id) => {
              const p = products[id]
              return (
                <button key={id} className="suggest" onClick={() => change(editing, choice(p))}>
                  <Photo p={p} />
                  {p.name} <b>{money(p.price)}</b>
                </button>
              )
            })}
        </Modal>
      )}
    </div>
  )
}
