import { toItems, type HeapItem } from './heap'
import { parseCode, Recorder } from './recorder'
import { num } from './tree'
import type { Ask, Aux, Marks, Run, Tree } from './types'

export type DeapEnd = 'min' | 'max'
export interface DeapItem extends HeapItem {
  /** جای خالیِ موقت هنگام حذف */
  hole?: boolean
}
export interface DeapResult {
  deap: DeapItem[]
  run: Run
}

/** شناسهٔ ریشهٔ خالی؛ شناسهٔ گره‌های واقعی از ۱ شروع می‌شود */
export const EMPTY_ROOT = 0
/** عنصرها در کد از خانهٔ ۲ شروع می‌شوند و در آرایهٔ ما از صفر */
const FIRST = 2

const at = (d: DeapItem[], p: number) => d[p - FIRST]
const lastIndex = (d: DeapItem[]) => d.length + FIRST - 1
const half = (p: number) => 2 ** (Math.floor(Math.log2(p)) - 1)
export const isMaxSide = (p: number) => (p & half(p)) !== 0

export function deapToTree(d: DeapItem[]): Tree {
  if (!d.length) return null
  const build = (p: number): Tree => {
    if (p > lastIndex(d)) return null
    const { id, value, hole } = at(d, p)
    return { id, value, ...(hole && { label: '' }), left: build(2 * p), right: build(2 * p + 1) }
  }
  return { id: EMPTY_ROOT, value: 0, label: '', left: build(2), right: build(3) }
}

export const deapAux = (d: DeapItem[]): Aux => ({
  kind: 'array',
  title: 'آرایهٔ Deap',
  hint: 'خانهٔ 1 ریشهٔ خالی است. فرزندان خانهٔ i در خانه‌های 2i و 2i+1 هستند.',
  start: 1,
  items: [{ id: EMPTY_ROOT, label: '-' }, ...d.map((x) => ({ id: x.id, label: x.hole ? ' ' : String(x.value) }))],
})

/**
 * نظیر خانهٔ p در هرم مقابل.
 * برای سمت بیشینه، گرهٔ کمینهٔ نظیر ممکن است فرزندانی داشته باشد که نظیر آن‌ها هم p است؛
 * پس بزرگ‌ترینِ آن‌ها را برمی‌گردانیم.
 */
export function partner(d: DeapItem[], p: number): number | null {
  if (isMaxSide(p)) {
    const q = p - half(p)
    let best = q
    for (const c of [2 * q, 2 * q + 1]) if (c <= lastIndex(d) && at(d, c).value > at(d, best).value) best = c
    return best
  }
  let q = p + half(p)
  if (q > lastIndex(d)) q >>= 1
  return q > 1 ? q : null
}

const placeSource = `

def place(deap, p):
    q = partner(deap, p)  #@partner alone
    if q is None:  #@alone
        return  #@alone
    low, high = (q, p) if is_max_side(p) else (p, q)
    if deap[low] > deap[high]:  #@cross fine
        deap[low], deap[high] = deap[high], deap[low]  #@cross
        p = q  #@cross
    bubble_up(deap, p)

def bubble_up(deap, p):
    while p // 2 > 1:  #@top
        parent = p // 2  #@compare stop
        if in_order(deap, parent, p):  #@compare stop
            break  #@stop
        deap[p], deap[parent] = deap[parent], deap[p]  #@swap
        p = parent  #@swap

def is_max_side(p):
    return p & 2 ** (p.bit_length() - 2) != 0

def in_order(deap, parent, p):
    if is_max_side(p):
        return deap[parent] >= deap[p]
    return deap[parent] <= deap[p]

def partner(deap, p):
    half = 2 ** (p.bit_length() - 2)
    if is_max_side(p):
        q = p - half  #@to-min
        group = [i for i in (q, 2*q, 2*q + 1) if i < len(deap)]  #@to-min
        return max(group, key=lambda i: deap[i])  #@to-min
    q = p + half  #@to-max
    if q >= len(deap):  #@to-max
        q = q // 2  #@to-max
    return q if q > 1 else None  #@to-max`

const extractSource = (end: DeapEnd) => `
def extract_${end}(deap):
    ${end === 'min' ? 'p = 2' : 'p = 3 if len(deap) > 3 else 2'}  #@take
    result = deap[p]  #@take
    last = deap.pop()  #@last only
    if p >= len(deap):  #@only
        return result  #@only
    while 2*p < len(deap):  #@down
        c = 2*p  #@down
        if c + 1 < len(deap) and deap[c + 1] ${end === 'min' ? '<' : '>'} deap[c]:  #@down
            c = c + 1  #@down
        deap[p] = deap[c]  #@down
        p = c  #@down
    deap[p] = last  #@fill
    place(deap, p)  #@fill
    return result  #@return`

export const deapCode = {
  insert: parseCode(
    `
def insert(deap, key):
    deap.append(key)  #@append
    place(deap, len(deap) - 1)  #@append` + placeSource,
  ),
  min: parseCode(extractSource('min') + placeSource),
  max: parseCode(extractSource('max') + placeSource),
}

const sideName = (p: number) => (isMaxSide(p) ? 'هرم بیشینه' : 'هرم کمینه')

class DeapEditor {
  readonly deap: DeapItem[]
  readonly rec: Recorder

  constructor(source: DeapItem[], code: Run['code']) {
    this.deap = [...source]
    this.rec = new Recorder(code, () => deapToTree(this.deap))
  }

  get result(): DeapResult {
    return { deap: this.deap, run: this.rec.run }
  }

  add(tags: string, message: string, marks: Marks = {}, ask?: Ask, link?: [number, number]) {
    this.rec.add(tags, message, { marks, aux: deapAux(this.deap), ask, link })
  }

  swap(p: number, q: number) {
    const d = this.deap
    ;[d[p - FIRST], d[q - FIRST]] = [d[q - FIRST], d[p - FIRST]]
  }

  /** مقایسه با نظیر و بعد بالا رفتن در هرم درست */
  place(p: number) {
    const { deap } = this
    const item = at(deap, p)
    const v = num(item.value)
    const q = partner(deap, p)
    if (q === null) {
      this.add('alone', `${v} تنها عنصر است و نظیری ندارد؛ کار تمام است.`, { [item.id]: 'done' })
      return
    }
    const other = at(deap, q)
    const o = num(other.value)
    const maxSide = isMaxSide(p)
    const direct = maxSide ? p - half(p) : p + half(p)
    const why =
      q === direct
        ? `نظیر ${v} در ${sideName(q)}، گرهٔ هم‌جایگاهش ${o} است.`
        : maxSide
          ? `گرهٔ هم‌جایگاه ${v} در هرم کمینه ${num(at(deap, direct).value)} است، ولی فرزند دارد و نظیر آن فرزندها هم همین خانه است؛ پس با بزرگ‌ترینشان ${o} مقایسه می‌کنیم.`
          : `جایگاه نظیر ${v} در هرم بیشینه خالی است؛ پس پدر آن جایگاه یعنی ${o} نظیر حساب می‌شود.`
    const link: [number, number] = [item.id, other.id]
    this.add(
      `partner ${maxSide ? 'to-min' : 'to-max'}`,
      why,
      { [item.id]: 'active', [other.id]: 'target' },
      {
        kind: 'node',
        prompt: `${v} در ${sideName(p)} است. باید با کدام گره از ${sideName(q)} مقایسه شود؟ روی آن کلیک کن.`,
        focus: item.id,
        answer: other.id,
      },
      link,
    )
    const crossed = maxSide ? item.value < other.value : item.value > other.value
    const ask: Ask = {
      kind: 'choice',
      prompt: `${v} در ${sideName(p)} و نظیرش ${o} در ${sideName(q)} است. حالا چه؟`,
      focus: item.id,
      options: ['با نظیرش جابه‌جا می‌شود', 'سمتش درست است'],
      answer: crossed ? 0 : 1,
    }
    if (crossed) {
      this.swap(p, q)
      this.add(
        'cross',
        `مقدار سمت کمینه نباید از نظیرش بزرگ‌تر باشد؛ پس جابه‌جا شدند و ${v} به ${sideName(q)} رفت.`,
        { [item.id]: 'active', [other.id]: 'path' },
        ask,
        link,
      )
      p = q
    } else {
      this.add(
        'fine',
        `مقدار سمت کمینه از نظیرش بزرگ‌تر نیست؛ پس ${v} در ${sideName(p)} می‌ماند.`,
        { [item.id]: 'active', [other.id]: 'path' },
        ask,
        link,
      )
    }
    this.bubbleUp(p)
  }

  private bubbleUp(p: number) {
    const { deap } = this
    const item = at(deap, p)
    const v = num(item.value)
    const maxSide = isMaxSide(p)
    const word = maxSide ? 'بزرگ‌تر' : 'کوچک‌تر'
    while (p >> 1 > 1) {
      const up = p >> 1
      const parent = at(deap, up)
      const moves = maxSide ? item.value > parent.value : item.value < parent.value
      this.add(
        moves ? 'compare' : 'stop',
        `${v} از پدرش ${num(parent.value)} ${word} ${moves ? 'است؛ باید بالا برود.' : 'نیست؛ همین‌جا می‌ماند.'}`,
        { [item.id]: moves ? 'active' : 'done', [parent.id]: moves ? 'target' : 'path' },
        {
          kind: 'choice',
          prompt: `${v} در ${sideName(p)} فرزند ${num(parent.value)} است. حالا چه؟`,
          focus: item.id,
          options: ['با پدرش جابه‌جا می‌شود', 'همین‌جا می‌ماند'],
          answer: moves ? 0 : 1,
        },
      )
      if (!moves) return
      this.swap(p, up)
      this.add('swap', `${v} یک سطح بالا رفت.`, { [item.id]: 'active', [parent.id]: 'path' })
      p = up
    }
    this.add('top', `${v} به بالای ${sideName(p)} رسید؛ کار تمام است.`, { [item.id]: 'done' })
  }
}

export function deapInsert(source: DeapItem[], value: number): DeapResult {
  const ed = new DeapEditor(source, deapCode.insert)
  const [item] = toItems([value])
  ed.deap.push(item)
  const p = lastIndex(ed.deap)
  ed.add('append', `${num(value)} در اولین خانهٔ خالی آرایه می‌نشیند؛ این خانه در ${sideName(p)} است.`, {
    [item.id]: 'active',
  })
  ed.place(p)
  return ed.result
}

export function deapExtract(source: DeapItem[], end: DeapEnd): DeapResult {
  const ed = new DeapEditor(source, deapCode[end])
  const { deap } = ed
  if (!deap.length) {
    ed.add('', 'Deap خالی است؛ چیزی برای برداشتن نیست.')
    return ed.result
  }
  const word = end === 'min' ? 'کوچک‌ترین' : 'بزرگ‌ترین'
  let p = end === 'max' && deap.length > 1 ? 3 : 2
  const taken = at(deap, p)
  const t = num(taken.value)
  ed.add(
    'take',
    deap.length === 1
      ? `فقط ${t} مانده است؛ هم کوچک‌ترین است هم بزرگ‌ترین.`
      : `${word} مقدار همیشه بالای ${sideName(p)} است: ${t}. آن را برمی‌داریم.`,
    { [taken.id]: 'bad' },
  )
  const last = deap.pop()!
  if (last === taken) {
    ed.add('only', `${t} آخرین خانهٔ آرایه بود؛ بدون هیچ جابه‌جایی حذف شد.`)
    return ed.result
  }
  const l = num(last.value)
  const hole: DeapItem = { ...taken, hole: true }
  deap[p - FIRST] = hole
  ed.add('last', `آخرین عنصر آرایه، ${l}، را کنار می‌گذاریم. جای ${t} حالا یک حفرهٔ خالی است.`, { [hole.id]: 'active' })
  while (2 * p <= lastIndex(deap)) {
    let c = 2 * p
    if (c + 1 <= lastIndex(deap)) {
      const [a, b] = [at(deap, c).value, at(deap, c + 1).value]
      if (end === 'min' ? b < a : b > a) c++
    }
    const child = at(deap, c)
    ed.swap(p, c)
    ed.add(
      'down',
      `${word} فرزند حفره، ${num(child.value)}، بالا می‌آید و حفره یک سطح پایین می‌رود.`,
      { [hole.id]: 'active', [child.id]: 'done' },
      {
        kind: 'node',
        prompt: `در ${sideName(p)} هستیم. کدام گره باید حفرهٔ خالی را پر کند؟ روی آن کلیک کن.`,
        focus: hole.id,
        answer: child.id,
      },
    )
    p = c
  }
  deap[p - FIRST] = last
  ed.add('fill', `حفره به برگ رسید؛ ${l} را در آن می‌گذاریم و مثل درج، جایش را درست می‌کنیم.`, { [last.id]: 'active' })
  ed.place(p)
  ed.add('return', `${t} برگردانده شد و Deap دوباره معتبر است.`)
  return ed.result
}

export const buildDeap = (values: number[]): DeapItem[] =>
  values.reduce<DeapItem[]>((d, v) => deapInsert(d, v).deap, [])
