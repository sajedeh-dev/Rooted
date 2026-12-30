import { parseCode, Recorder } from './recorder'
import { num } from './tree'
import type { Aux, Marks, Run, Tree, TreeNode } from './types'

export type Order = 'pre' | 'in' | 'post' | 'level'

export const orderNames: Record<Order, string> = {
  pre: 'پیش‌ترتیب',
  in: 'میان‌ترتیب',
  post: 'پس‌ترتیب',
  level: 'سطحی',
}

const fnNames = { pre: 'preorder', in: 'inorder', post: 'postorder' }
type Part = 'visit' | 'left' | 'right'
const parts: Record<'pre' | 'in' | 'post', Part[]> = {
  pre: ['visit', 'left', 'right'],
  in: ['left', 'visit', 'right'],
  post: ['left', 'right', 'visit'],
}

const recursiveCode = (order: 'pre' | 'in' | 'post') => {
  const fn = fnNames[order]
  const body: Record<Part, string> = {
    visit: '    print(node.key)  #@visit',
    left: `    ${fn}(node.left)  #@left`,
    right: `    ${fn}(node.right)  #@right`,
  }
  return `def ${fn}(node):  #@call\n    if node is None:\n        return\n${parts[order].map((p) => body[p]).join('\n')}`
}

const levelCode = `
from collections import deque

def level_order(root):
    queue = deque([root])  #@init
    while queue:
        node = queue.popleft()  #@visit
        print(node.key)  #@visit
        if node.left:  #@push
            queue.append(node.left)  #@push
        if node.right:  #@push
            queue.append(node.right)  #@push`

export const traversalCode: Record<Order, ReturnType<typeof parseCode>> = {
  pre: parseCode(recursiveCode('pre')),
  in: parseCode(recursiveCode('in')),
  post: parseCode(recursiveCode('post')),
  level: parseCode(levelCode),
}

const whyVisit = {
  pre: (v: string) => `در پیش‌ترتیب هر گره پیش از فرزندانش چاپ می‌شود؛ پس ${v} همین حالا چاپ می‌شود.`,
  in: (v: string, n: TreeNode) =>
    n.left ? `زیردرخت چپِ ${v} تمام شد؛ حالا نوبت چاپ خودش است.` : `${v} فرزند چپ ندارد؛ پس نوبت چاپ خودش است.`,
  post: (v: string, n: TreeNode) =>
    n.left || n.right ? `همهٔ زیردرخت‌های ${v} تمام شدند؛ حالا خودش چاپ می‌شود.` : `${v} برگ است و فرزندی ندارد؛ پس چاپ می‌شود.`,
}

export function traverse(root: Tree, order: Order): Run {
  const rec = new Recorder(traversalCode[order], () => root)
  const output: number[] = []
  const done: Marks = {}
  if (!root) {
    rec.add('', 'درخت خالی است؛ چیزی برای پیمایش نیست.')
    return rec.run
  }
  const prompt = `پیمایش ${orderNames[order]}: گرهٔ بعدی که چاپ می‌شود کدام است؟ روی آن کلیک کن.`

  if (order === 'level') {
    const queue: TreeNode[] = [root]
    const aux = (): Aux => ({ kind: 'queue', items: queue.map((n) => ({ id: n.id, label: String(n.value) })) })
    rec.add('init', `ریشه (${num(root.value)}) را در صف می‌گذاریم.`, { aux: aux(), output: [] })
    while (queue.length) {
      const node = queue.shift()!
      output.push(node.value)
      rec.add('visit', `${num(node.value)} از سر صف بیرون می‌آید و چاپ می‌شود؛ هر که زودتر وارد شده، زودتر خارج می‌شود.`, {
        marks: { ...done, [node.id]: 'active' },
        aux: aux(),
        output: [...output],
        ask: { kind: 'node', prompt, answer: node.id },
      })
      const children = [node.left, node.right].filter((c): c is TreeNode => !!c)
      queue.push(...children)
      const marks: Marks = { ...done, [node.id]: 'active' }
      for (const c of children) marks[c.id] = 'path'
      rec.add(
        'push',
        children.length
          ? `فرزندان ${num(node.value)} یعنی ${children.map((c) => num(c.value)).join(' و ')} به ته صف می‌روند.`
          : `${num(node.value)} فرزندی ندارد؛ چیزی به صف اضافه نمی‌شود.`,
        { marks, aux: aux(), output: [...output] },
      )
      done[node.id] = 'done'
    }
  } else {
    const fn = fnNames[order]
    const stack: TreeNode[] = []
    const add = (tags: string, message: string, node: TreeNode, ask = false) => {
      const marks: Marks = {}
      for (const s of stack) marks[s.id] = 'path'
      rec.add(tags, message, {
        marks: { ...marks, ...done, [node.id]: 'active' },
        aux: { kind: 'stack', items: stack.map((n) => ({ id: n.id, label: `${fn}(${n.value})` })) },
        output: [...output],
        ask: ask ? { kind: 'node', prompt, answer: node.id } : undefined,
      })
    }
    const visit = (node: TreeNode) => {
      const v = num(node.value)
      stack.push(node)
      add('call', `تابع برای گرهٔ ${v} صدا زده شد و روی پشته رفت.`, node)
      for (const part of parts[order]) {
        if (part === 'visit') {
          output.push(node.value)
          add('visit', whyVisit[order](v, node), node, true)
          done[node.id] = 'done'
          continue
        }
        const child = node[part]
        const side = part === 'left' ? 'چپ' : 'راست'
        add(
          part,
          child ? `از ${v} به زیردرخت ${side} می‌رویم.` : `${v} فرزند ${side} ندارد؛ این فراخوانی بلافاصله برمی‌گردد.`,
          node,
        )
        if (child) visit(child)
      }
      stack.pop()
    }
    visit(root)
  }
  rec.add('', `پیمایش ${orderNames[order]} تمام شد؛ هر ${num(output.length)} گره یک بار چاپ شد.`, {
    marks: { ...done },
    aux: { kind: order === 'level' ? 'queue' : 'stack', items: [] },
    output: [...output],
  })
  return rec.run
}
