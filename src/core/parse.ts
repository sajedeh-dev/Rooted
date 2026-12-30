import { createNode } from './tree'
import type { TreeNode } from './types'

export const MAX_NODES = 25
const LIMIT = 999

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

const toLatin = (s: string) =>
  s.replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0)).replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))

const tokens = (s: string) => toLatin(s).split(/[\s,،;]+/).filter(Boolean)

function toNumber(token: string): number | null {
  const v = /^[+-]?\d+$/.test(token) ? Number(token) : NaN
  return Math.abs(v) <= LIMIT ? v : null
}

export function parseValue(s: string): Parsed<number> {
  const list = tokens(s)
  if (!list.length) return { ok: false, error: 'کادر خالی است؛ یک عدد در همین کادر بنویس، بعد دوباره دکمه را بزن.' }
  const v = list.length === 1 ? toNumber(list[0]) : null
  return v === null ? { ok: false, error: `یک عدد صحیح تا ${LIMIT} وارد کن.` } : { ok: true, value: v }
}

export function parseList(s: string, unique: boolean): Parsed<number[]> {
  const list = tokens(s)
  if (!list.length) return { ok: false, error: 'چند عدد با فاصله وارد کن؛ مثلاً 50 30 70.' }
  const values: number[] = []
  for (const t of list) {
    const v = toNumber(t)
    if (v === null) return { ok: false, error: `«${t}» عدد صحیح تا ${LIMIT} نیست.` }
    if (!unique || !values.includes(v)) values.push(v)
  }
  if (values.length > MAX_NODES) return { ok: false, error: `حداکثر ${MAX_NODES} عدد مجاز است.` }
  return { ok: true, value: values }
}

/** ورودی سطح‌به‌سطح؛ خط تیره یعنی «فرزند ندارد»: ‎1 2 3 - 4 */
export function parseLevelOrder(s: string): Parsed<TreeNode> {
  const list = tokens(s)
  if (!list.length || list[0] === '-') return { ok: false, error: 'عدد اول ریشه است و باید وارد شود.' }
  const nodes: (TreeNode | null)[] = []
  for (const t of list) {
    const v = t === '-' ? null : toNumber(t)
    if (v === null && t !== '-') return { ok: false, error: `«${t}» عدد صحیح تا ${LIMIT} نیست.` }
    nodes.push(v === null ? null : createNode(v))
  }
  if (nodes.filter(Boolean).length > MAX_NODES) return { ok: false, error: `حداکثر ${MAX_NODES} گره مجاز است.` }
  const queue = [nodes[0]!]
  let i = 1
  while (queue.length && i < nodes.length) {
    const parent = queue.shift()!
    for (const side of ['left', 'right'] as const) {
      const child = nodes[i++] ?? null
      parent[side] = child
      if (child) queue.push(child)
    }
  }
  if (i < nodes.length) return { ok: false, error: 'بعضی عددها پدر ندارند؛ خط تیره‌ها را بررسی کن.' }
  return { ok: true, value: nodes[0]! }
}
