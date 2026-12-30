import { parseCode, Recorder } from './recorder'
import { newId, num } from './tree'
import type { Aux, Marks, Run, Tree } from './types'

export type HeapKind = 'max' | 'min'
export interface HeapItem {
  id: number
  value: number
}
export interface HeapResult {
  heap: HeapItem[]
  run: Run
}

export const toItems = (values: number[]): HeapItem[] => values.map((value) => ({ id: newId(), value }))

export const heapToTree = (heap: HeapItem[], i = 0): Tree =>
  i < heap.length ? { ...heap[i], left: heapToTree(heap, 2 * i + 1), right: heapToTree(heap, 2 * i + 2) } : null

export const heapAux = (heap: HeapItem[]): Aux => ({
  kind: 'array',
  items: heap.map((x) => ({ id: x.id, label: String(x.value) })),
})

const siftDownSource = (kind: HeapKind) => `

def sift_down(heap, i):
    while True:
        best = i
        for c in (2*i + 1, 2*i + 2):  #@pick
            if c < len(heap) and heap[c] ${kind === 'max' ? '>' : '<'} heap[best]:  #@pick
                best = c  #@pick
        if best == i:  #@stop
            return  #@stop
        heap[i], heap[best] = heap[best], heap[i]  #@swap
        i = best  #@swap`

const sources = (kind: HeapKind) => ({
  insert: parseCode(`
def insert(heap, key):
    heap.append(key)  #@append
    i = len(heap) - 1  #@append
    while i > 0:  #@root
        parent = (i - 1) // 2  #@compare stop
        if heap[i] ${kind === 'max' ? '<=' : '>='} heap[parent]:  #@compare stop
            break  #@stop
        heap[i], heap[parent] = heap[parent], heap[i]  #@swap
        i = parent  #@swap`),
  extract: parseCode(
    `
def extract_${kind}(heap):
    top = heap[0]  #@top
    last = heap.pop()  #@last
    if heap:  #@last
        heap[0] = last  #@last
        sift_down(heap, 0)
    return top  #@return` + siftDownSource(kind),
  ),
  build: parseCode(
    `
def build_heap(heap):
    last_parent = len(heap) // 2 - 1  #@start
    for i in range(last_parent, -1, -1):  #@each
        sift_down(heap, i)  #@each` + siftDownSource(kind),
  ),
})

export const heapCode = { max: sources('max'), min: sources('min') }

const beats = (kind: HeapKind, a: HeapItem, b: HeapItem) => (kind === 'max' ? a.value > b.value : a.value < b.value)
const word = (kind: HeapKind) => (kind === 'max' ? 'بزرگ‌تر' : 'کوچک‌تر')

const recorder = (heap: HeapItem[], code: Run['code']) => {
  const rec = new Recorder(code, () => heapToTree(heap))
  const add = (tags: string, message: string, marks: Marks = {}, ask?: Run['steps'][number]['ask']) =>
    rec.add(tags, message, { marks, aux: heapAux(heap), ask })
  return { rec, add }
}
type Add = ReturnType<typeof recorder>['add']

const swap = (heap: HeapItem[], i: number, j: number) => {
  ;[heap[i], heap[j]] = [heap[j], heap[i]]
}

function siftDown(heap: HeapItem[], start: number, kind: HeapKind, add: Add) {
  let i = start
  for (;;) {
    const item = heap[i]
    const children = [2 * i + 1, 2 * i + 2].filter((c) => c < heap.length)
    let best = i
    for (const c of children) if (beats(kind, heap[c], heap[best])) best = c
    const marks: Marks = { [item.id]: 'active' }
    for (const c of children) marks[heap[c].id] = 'path'
    const ask = children.length
      ? {
          kind: 'node' as const,
          prompt: `نوبت ${num(item.value)} است. کدام گره باید در این جایگاه قرار بگیرد؟ اگر جایش درست است، روی خودش کلیک کن.`,
          focus: item.id,
          answer: heap[best].id,
        }
      : undefined
    if (best === i) {
      add(
        'stop',
        children.length
          ? `هیچ فرزندی از ${num(item.value)} ${word(kind)} نیست؛ جایش درست است.`
          : `${num(item.value)} به برگ رسید؛ جایش درست است.`,
        { ...marks, [item.id]: 'done' },
        ask,
      )
      return
    }
    add(
      'pick',
      `از بین ${num(item.value)} و فرزندانش، ${num(heap[best].value)} از همه ${word(kind)} است؛ پس باید بالا بیاید.`,
      { ...marks, [heap[best].id]: 'target' },
      ask,
    )
    swap(heap, i, best)
    add('swap', `${num(item.value)} و ${num(heap[i].value)} جابه‌جا شدند.`, {
      [item.id]: 'active',
      [heap[i].id]: 'done',
    })
    i = best
  }
}

export function heapInsert(source: HeapItem[], value: number, kind: HeapKind): HeapResult {
  const heap = [...source]
  const { rec, add } = recorder(heap, heapCode[kind].insert)
  const [item] = toItems([value])
  heap.push(item)
  const v = num(value)
  add('append', `${v} را به ته آرایه اضافه می‌کنیم؛ یعنی اولین جای خالی در آخرین سطح.`, { [item.id]: 'active' })
  let i = heap.length - 1
  while (i > 0) {
    const p = (i - 1) >> 1
    const parent = heap[p]
    const up = beats(kind, item, parent)
    add(
      up ? 'compare' : 'stop',
      up
        ? `${v} از پدرش ${num(parent.value)} ${word(kind)} است؛ باید جابه‌جا شوند.`
        : `${v} از پدرش ${num(parent.value)} ${word(kind)} نیست؛ همین‌جا می‌ماند.`,
      { [item.id]: up ? 'active' : 'done', [parent.id]: up ? 'target' : 'path' },
      {
        kind: 'choice',
        prompt: `${v} فرزند ${num(parent.value)} است و هرم ${kind === 'max' ? 'بیشینه' : 'کمینه'} داریم. حالا چه؟`,
        focus: item.id,
        options: ['با پدرش جابه‌جا می‌شود', 'همین‌جا می‌ماند'],
        answer: up ? 0 : 1,
      },
    )
    if (!up) return { heap, run: rec.run }
    swap(heap, i, p)
    add('swap', `${v} یک سطح بالا رفت و ${num(parent.value)} پایین آمد.`, { [item.id]: 'active', [parent.id]: 'path' })
    i = p
  }
  add('root', `${v} به ریشه رسید و دیگر پدری ندارد؛ کار تمام است.`, { [item.id]: 'done' })
  return { heap, run: rec.run }
}

export function heapExtract(source: HeapItem[], kind: HeapKind): HeapResult {
  const heap = [...source]
  const { rec, add } = recorder(heap, heapCode[kind].extract)
  if (!heap.length) {
    add('', 'هرم خالی است؛ چیزی برای برداشتن نیست.')
    return { heap, run: rec.run }
  }
  const top = heap[0]
  const name = kind === 'max' ? 'بزرگ‌ترین' : 'کوچک‌ترین'
  add('top', `${name} مقدار همیشه در ریشه است: ${num(top.value)}. آن را برمی‌داریم.`, { [top.id]: 'bad' })
  const last = heap.pop()!
  if (heap.length) {
    heap[0] = last
    add(
      'last',
      `آخرین عنصر آرایه، ${num(last.value)}، به ریشه می‌آید تا شکل درخت کامل بماند.`,
      { [last.id]: 'active' },
      {
        kind: 'node',
        prompt: `ریشه (${num(top.value)}) برداشته می‌شود. کدام گره موقتاً به ریشه می‌آید؟`,
        focus: top.id,
        answer: last.id,
      },
    )
    siftDown(heap, 0, kind, add)
  }
  add('return', `${num(top.value)} برگردانده شد${heap.length ? ' و درخت دوباره یک هرم معتبر است' : ' و هرم خالی شد'}.`)
  return { heap, run: rec.run }
}

export function heapBuild(items: HeapItem[], kind: HeapKind): HeapResult {
  const heap = [...items]
  const { rec, add } = recorder(heap, heapCode[kind].build)
  add('start', 'آرایه را همان‌طور که هست به شکل درخت کامل می‌بینیم. برگ‌ها از قبل هرم‌اند؛ از آخرین پدر شروع می‌کنیم.')
  for (let i = (heap.length >> 1) - 1; i >= 0; i--) {
    add('each', `سراغ خانهٔ ${num(i)} آرایه با مقدار ${num(heap[i].value)} می‌رویم.`, { [heap[i].id]: 'active' })
    siftDown(heap, i, kind, add)
  }
  add('', 'همهٔ پدرها بررسی شدند؛ حالا کل آرایه یک هرم معتبر است.')
  return { heap, run: rec.run }
}
