import { height, nodesOf, num, pick } from './tree'
import type { TreeNode } from './types'

export interface NodeInfo {
  node: TreeNode
  parent: TreeNode | null
  children: TreeNode[]
  sibling: TreeNode | null
  /** از ریشه تا پدر */
  ancestors: TreeNode[]
  descendants: TreeNode[]
  depth: number
  height: number
}

export function describe(root: TreeNode): NodeInfo[] {
  const result: NodeInfo[] = []
  const walk = (node: TreeNode, ancestors: TreeNode[]) => {
    const parent = ancestors.at(-1) ?? null
    const children = [node.left, node.right].filter((c): c is TreeNode => !!c)
    result.push({
      node,
      parent,
      children,
      sibling: parent && (parent.left === node ? parent.right : parent.left),
      ancestors,
      descendants: nodesOf(node).filter((n) => n !== node),
      depth: ancestors.length,
      height: height(node),
    })
    for (const c of children) walk(c, [...ancestors, node])
  }
  walk(root, [])
  return result
}

export interface Task {
  prompt: string
  answer: number[]
  explain: string
}

export function makeTask(root: TreeNode, previous?: string): Task {
  const infos = describe(root)
  const inner = infos.filter((i) => i.children.length)
  const nonRoot = infos.filter((i) => i.parent)
  const ids = (list: NodeInfo[]) => list.map((i) => i.node.id)
  const tasks: Task[] = [
    { prompt: 'ریشهٔ درخت را انتخاب کن.', answer: [root.id], explain: 'ریشه تنها گره‌ای است که پدر ندارد.' },
    {
      prompt: 'همهٔ برگ‌ها را انتخاب کن.',
      answer: ids(infos.filter((i) => !i.children.length)),
      explain: 'برگ گره‌ای است که هیچ فرزندی ندارد؛ فرقی نمی‌کند در کدام سطح باشد.',
    },
  ]
  if (nonRoot.length) {
    const a = pick(nonRoot)
    tasks.push({
      prompt: `پدر ${num(a.node.value)} را انتخاب کن.`,
      answer: [a.parent!.id],
      explain: 'پدر، گره‌ای است که مستقیم بالای این گره به آن وصل است.',
    })
    const b = pick(nonRoot)
    tasks.push({
      prompt: `همهٔ اجداد ${num(b.node.value)} را انتخاب کن.`,
      answer: b.ancestors.map((n) => n.id),
      explain: 'اجداد، همهٔ گره‌های مسیر این گره تا ریشه‌اند؛ خود ریشه هم جزو آن‌هاست.',
    })
    const c = pick(inner)
    tasks.push({
      prompt: `همهٔ نوادگان ${num(c.node.value)} را انتخاب کن.`,
      answer: c.descendants.map((n) => n.id),
      explain: 'نوادگان، همهٔ گره‌های پایین این گره‌اند؛ نه فقط فرزندان مستقیم.',
    })
    const depth = pick(nonRoot).depth
    tasks.push({
      prompt: `همهٔ گره‌های عمق ${num(depth)} را انتخاب کن.`,
      answer: ids(infos.filter((i) => i.depth === depth)),
      explain: 'عمق یعنی تعداد یال‌ها از ریشه تا گره؛ عمق ریشه صفر است.',
    })
    const h = pick(inner).height
    tasks.push({
      prompt: `همهٔ گره‌هایی را انتخاب کن که ارتفاعشان ${num(h)} است.`,
      answer: ids(infos.filter((i) => i.height === h)),
      explain: 'ارتفاع یعنی تعداد یال‌ها تا دورترین برگِ زیر گره؛ ارتفاع برگ صفر است.',
    })
  }
  const withSibling = infos.filter((i) => i.sibling)
  if (withSibling.length) {
    const s = pick(withSibling)
    tasks.push({
      prompt: `همزاد ${num(s.node.value)} را انتخاب کن.`,
      answer: [s.sibling!.id],
      explain: 'همزادها (sibling) گره‌هایی با پدر مشترک‌اند.',
    })
  }
  return pick(tasks.filter((t) => t.prompt !== previous))
}
