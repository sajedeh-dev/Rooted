import { describe as suite, expect, it } from 'vitest'
import { describe as describeTree, makeTask } from './basics'
import { deapExtract, deapInsert, isMaxSide, type DeapItem } from './deap'
import { heapBuild, heapExtract, heapInsert, toItems, type HeapItem, type HeapKind } from './heap'
import { parseLevelOrder, parseList, parseValue } from './parse'
import { buildTree, insert, remove, search } from './searchTree'
import { traverse } from './traversal'
import { balance, height, nodesOf, pick, randomTree, randomValues } from './tree'
import type { Run, Tree, TreeNode } from './types'

/** قرارداد هر اجرا: برچسب‌ها در کد باشند و سؤال‌ها جواب معتبر داشته باشند */
function checkRun(run: Run) {
  const tags = new Set(run.code.flatMap((l) => l.tags))
  expect(run.steps.length).toBeGreaterThan(0)
  run.steps.forEach((s, i) => {
    for (const t of s.tags.split(' ').filter(Boolean)) expect(tags, `tag ${t}`).toContain(t)
    if (!s.ask) return
    const before = nodesOf(run.steps[Math.max(0, i - 1)].tree).map((n) => n.id)
    if (s.ask.kind === 'node') expect(before).toContain(s.ask.answer)
    else expect(s.ask.options[s.ask.answer]).toBeDefined()
    if (s.ask.focus !== undefined) expect(before).toContain(s.ask.focus)
  })
}
const values = (t: Tree) => nodesOf(t).map((n) => n.value)
const sorted = (xs: Iterable<number>) => [...xs].sort((a, b) => a - b)

suite('BST and AVL', () => {
  for (const variant of ['bst', 'avl'] as const) {
    it(`${variant}: random operations match a Set`, () => {
      for (let round = 0; round < 60; round++) {
        let tree: Tree = null
        const set = new Set<number>()
        for (let i = 0; i < 40; i++) {
          const key = pick(randomValues(10, 25))
          const frozen = JSON.stringify(tree)
          const op = Math.random() < 0.6 ? insert : remove
          const result = op(tree, key, variant)
          expect(JSON.stringify(tree)).toBe(frozen)
          checkRun(result.run)
          expect(result.run.steps.at(-1)!.tree).toEqual(result.tree)
          tree = result.tree
          if (op === insert) set.add(key)
          else set.delete(key)
          expect(values(tree)).toEqual(sorted(set))
          expect(new Set(nodesOf(tree).map((n) => n.id)).size).toBe(set.size)
          if (variant === 'avl') for (const n of nodesOf(tree)) expect(Math.abs(balance(n))).toBeLessThan(2)
          const found = search(tree, key)
          checkRun(found.run)
          expect(found.run.steps.at(-1)!.tags).toBe(set.has(key) ? 'eq' : 'miss')
        }
      }
    })
  }

  it('performs the four AVL cases', () => {
    const cases: [number[], string][] = [
      [[30, 20, 10], 'right'],
      [[10, 20, 30], 'left'],
      [[30, 10, 20], 'lr'],
      [[10, 30, 20], 'rl'],
    ]
    for (const [keys, tag] of cases) {
      const { tree, run } = insert(buildTree(keys.slice(0, 2), 'avl'), keys[2], 'avl')
      expect(run.steps.some((s) => s.tags === tag)).toBe(true)
      expect([tree!.value, tree!.left!.value, tree!.right!.value]).toEqual([20, 10, 30])
    }
  })

  it('sorted input degenerates in BST but not in AVL', () => {
    const keys = [1, 2, 3, 4, 5, 6, 7]
    expect(height(buildTree(keys, 'bst'))).toBe(6)
    expect(height(buildTree(keys, 'avl'))).toBe(2)
  })
})

suite('traversals', () => {
  const pre = (n: Tree): number[] => (n ? [n.value, ...pre(n.left), ...pre(n.right)] : [])
  const post = (n: Tree): number[] => (n ? [...post(n.left), ...post(n.right), n.value] : [])
  const level = (root: TreeNode) =>
    describeTree(root)
      .map((i, k) => ({ i, k }))
      .sort((a, b) => a.i.depth - b.i.depth || a.k - b.k)
      .map((x) => x.i.node.value)
  it('match reference implementations', () => {
    for (let i = 0; i < 100; i++) {
      const root = randomTree()
      const expected = { pre: pre(root), in: values(root), post: post(root), level: level(root) }
      for (const order of ['pre', 'in', 'post', 'level'] as const) {
        const run = traverse(root, order)
        checkRun(run)
        expect(run.steps.at(-1)!.output).toEqual(expected[order])
      }
    }
  })
})

suite('heap', () => {
  const valid = (h: HeapItem[], kind: HeapKind) =>
    h.every((x, i) => i === 0 || (kind === 'max' ? h[(i - 1) >> 1].value >= x.value : h[(i - 1) >> 1].value <= x.value))
  for (const kind of ['max', 'min'] as const) {
    it(`${kind}: build, insert and extract sort the input`, () => {
      for (let round = 0; round < 100; round++) {
        const input = Array.from({ length: 1 + (round % 15) }, () => pick([1, 2, 3, 5, 8, 13, 21, 34, 55]))
        const built = heapBuild(toItems(input), kind)
        checkRun(built.run)
        expect(valid(built.heap, kind)).toBe(true)
        const added = heapInsert(built.heap, 7, kind)
        checkRun(added.run)
        expect(valid(added.heap, kind)).toBe(true)
        let heap = added.heap
        const out: number[] = []
        while (heap.length) {
          out.push(heap[0].value)
          const r = heapExtract(heap, kind)
          checkRun(r.run)
          heap = r.heap
          expect(valid(heap, kind)).toBe(true)
        }
        const expected = sorted([...input, 7])
        expect(out).toEqual(kind === 'max' ? expected.reverse() : expected)
      }
    })
  }
})

suite('deap', () => {
  /** تعریف مستقل از پیاده‌سازی: دو هرم و شرط نظیر برای هر گرهٔ کمینه */
  const expectValid = (d: DeapItem[]) => {
    const key = (p: number) => d[p - 2].value
    const last = d.length + 1
    expect(d.some((x) => x.hole)).toBe(false)
    for (let p = 2; p <= last; p++) {
      const max = isMaxSide(p)
      if (p > 3) expect(max ? key(p >> 1) >= key(p) : key(p >> 1) <= key(p)).toBe(true)
      if (max) continue
      let q = p + 2 ** (p.toString(2).length - 2)
      if (q > last) q >>= 1
      if (q > 1) expect(key(p)).toBeLessThanOrEqual(key(q))
    }
  }
  it('knows the two sides', () => {
    expect([2, 3, 4, 5, 6, 7, 8, 11, 12, 15].filter(isMaxSide)).toEqual([3, 6, 7, 12, 15])
  })
  it('random operations match a sorted list', () => {
    for (let round = 0; round < 150; round++) {
      let deap: DeapItem[] = []
      let model: number[] = []
      for (let i = 0; i < 50; i++) {
        const op = i < 12 ? 0 : Math.random()
        const v = Math.floor(Math.random() * 40)
        const frozen = JSON.stringify(deap)
        const r = op < 0.5 ? deapInsert(deap, v) : deapExtract(deap, op < 0.75 ? 'min' : 'max')
        expect(JSON.stringify(deap)).toBe(frozen)
        model = op < 0.5 ? sorted([...model, v]) : op < 0.75 ? model.slice(1) : model.slice(0, -1)
        deap = r.deap
        checkRun(r.run)
        expectValid(deap)
        expect(sorted(deap.map((x) => x.value))).toEqual(model)
      }
    }
  })
})

suite('input and basics', () => {
  it('parses Persian digits, separators and bad input', () => {
    expect(parseValue('۴۲')).toEqual({ ok: true, value: 42 })
    expect(parseValue('4.5').ok).toBe(false)
    expect(parseValue('').ok).toBe(false)
    expect(parseList('۵۰، 30 ,70 30', true)).toEqual({ ok: true, value: [50, 30, 70] })
    expect(parseList('1 x', true).ok).toBe(false)
  })
  it('parses level order with gaps', () => {
    const r = parseLevelOrder('1 2 3 - 4')
    expect(r.ok && r.value.left!.right!.value).toBe(4)
    expect(parseLevelOrder('1 - - 4').ok).toBe(false)
    expect(parseLevelOrder('- 1').ok).toBe(false)
  })
  it('always makes answerable tasks', () => {
    for (let i = 0; i < 300; i++) expect(makeTask(randomTree()).answer.length).toBeGreaterThan(0)
  })
})
