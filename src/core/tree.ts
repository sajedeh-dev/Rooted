import type { Tree, TreeNode } from './types'

let nextId = 1
export const newId = () => nextId++

export const createNode = (value: number): TreeNode => ({ id: newId(), value, left: null, right: null })

export const cloneTree = (t: Tree): Tree =>
  t && { ...t, left: cloneTree(t.left), right: cloneTree(t.right) }

/** گره‌ها به ترتیب میان‌ترتیب */
export const nodesOf = (t: Tree): TreeNode[] => (t ? [...nodesOf(t.left), t, ...nodesOf(t.right)] : [])

/** ارتفاع بر حسب یال: برگ صفر و درخت خالی ۱- */
export const height = (t: Tree): number => (t ? 1 + Math.max(height(t.left), height(t.right)) : -1)

export const balance = (t: TreeNode) => height(t.left) - height(t.right)

/** عدد را در متن راست‌به‌چپ ایزوله می‌کند تا علامت منفی جابه‌جا نشود */
export const num = (v: number | string) => `\u2066${v}\u2069`

const randInt = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1))

export const pick = <T>(list: T[]): T => list[randInt(0, list.length - 1)]

export function randomValues(count: number, max = 99): number[] {
  const set = new Set<number>()
  while (set.size < count) set.add(randInt(1, max))
  return [...set]
}

/** درخت دودویی معمولی (بدون نظم خاص) با شکل تصادفی */
export function randomTree(count = randInt(7, 9), maxDepth = 3): TreeNode {
  const values = randomValues(count)
  const root = createNode(values[0])
  for (const value of values.slice(1)) {
    const slots: (() => void)[] = []
    const walk = (n: TreeNode, depth: number) => {
      if (depth >= maxDepth) return
      for (const side of ['left', 'right'] as const) {
        const child = n[side]
        if (child) walk(child, depth + 1)
        else slots.push(() => (n[side] = createNode(value)))
      }
    }
    walk(root, 0)
    pick(slots)()
  }
  return root
}
