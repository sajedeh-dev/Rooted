import { parseCode, Recorder } from './recorder'
import { balance, cloneTree, createNode, nodesOf, num } from './tree'
import type { Ask, Marks, Run, Tree, TreeNode } from './types'

export type Variant = 'bst' | 'avl'
export interface Result {
  tree: Tree
  run: Run
}

const rebalanceSource = `

def rebalance(node):
    bf = height(node.left) - height(node.right)  #@bf
    if bf > 1:  #@left-heavy
        if balance(node.left) < 0:
            node.left = rotate_left(node.left)  #@lr
        return rotate_right(node)  #@right
    if bf < -1:  #@right-heavy
        if balance(node.right) > 0:
            node.right = rotate_right(node.right)  #@rl
        return rotate_left(node)  #@left
    return node  #@ok`

const insertSource = (ret: string) => `
def insert(node, key):
    if node is None:
        return Node(key)  #@new
    if key < node.key:  #@lt
        node.left = insert(node.left, key)  #@lt
    elif key > node.key:  #@gt
        node.right = insert(node.right, key)  #@gt
    return ${ret}  #@return dup`

const deleteSource = (ret: string) => `
def delete(node, key):
    if node is None:
        return None  #@miss
    if key < node.key:  #@lt
        node.left = delete(node.left, key)  #@lt
    elif key > node.key:  #@gt
        node.right = delete(node.right, key)  #@gt
    elif node.left is None:  #@one-right
        return node.right  #@one-right
    elif node.right is None:  #@one-left
        return node.left  #@one-left
    else:  #@two
        succ = node.right  #@succ
        while succ.left:  #@succ
            succ = succ.left  #@succ
        node.key = succ.key  #@copy
        node.right = delete(node.right, succ.key)  #@remove
    return ${ret}  #@return`

export const searchTreeCode = {
  search: parseCode(`
def search(node, key):
    while node is not None:
        if key == node.key:  #@eq
            return node  #@eq
        if key < node.key:  #@lt
            node = node.left  #@lt
        else:  #@gt
            node = node.right  #@gt
    return None  #@miss`),
  bst: { insert: parseCode(insertSource('node')), delete: parseCode(deleteSource('node')) },
  avl: {
    insert: parseCode(insertSource('rebalance(node)') + rebalanceSource),
    delete: parseCode(deleteSource('rebalance(node)') + rebalanceSource),
  },
}

const marksOf = (path: TreeNode[], extra: Marks = {}): Marks => ({
  ...Object.fromEntries(path.map((n) => [n.id, 'path' as const])),
  ...extra,
})

class Editor {
  root: Tree
  readonly path: TreeNode[] = []
  readonly rec: Recorder

  constructor(
    tree: Tree,
    code: Run['code'],
    private readonly key: number,
  ) {
    this.root = cloneTree(tree)
    this.rec = new Recorder(code, () => this.root)
  }

  get result(): Result {
    return { tree: this.root, run: this.rec.run }
  }

  /** از ریشه پایین می‌رود؛ گره‌های ردشده در path می‌مانند */
  descend(ask: 'none' | 'side' | 'side-or-here'): TreeNode | null {
    let node = this.root
    while (node && node.value !== this.key) {
      const goLeft = this.key < node.value
      const side = goLeft ? 'چپ' : 'راست'
      this.rec.add(
        goLeft ? 'lt' : 'gt',
        `${num(this.key)} از ${num(node.value)} ${goLeft ? 'کوچک‌تر' : 'بزرگ‌تر'} است؛ پس به ${side} می‌رویم.`,
        { marks: marksOf(this.path, { [node.id]: 'active' }), ask: this.sideAsk(ask, node, goLeft ? 0 : 1) },
      )
      this.path.push(node)
      node = goLeft ? node.left : node.right
    }
    return node
  }

  sideAsk(mode: 'none' | 'side' | 'side-or-here', node: TreeNode, answer: number): Ask | undefined {
    if (mode === 'none') return undefined
    const options = ['به چپ می‌رویم', 'به راست می‌رویم']
    if (mode === 'side-or-here') options.push('همین گره است')
    return {
      kind: 'choice',
      prompt: `دنبال ${mode === 'side' ? 'جای ' : ''}${num(this.key)} هستیم و به ${num(node.value)} رسیده‌ایم. حالا چه؟`,
      focus: node.id,
      options,
      answer,
    }
  }

  replace(parent: TreeNode | undefined, old: TreeNode, next: Tree) {
    if (!parent) this.root = next
    else if (parent.left === old) parent.left = next
    else parent.right = next
  }

  private rotate(parent: TreeNode | undefined, node: TreeNode, dir: 'left' | 'right'): TreeNode {
    const other = dir === 'left' ? 'right' : 'left'
    const up = node[other]!
    node[other] = up[dir]
    up[dir] = node
    this.replace(parent, node, up)
    return up
  }

  /** برگشت از پایین به بالا و اصلاح تعادل */
  rebalance() {
    const { path, rec } = this
    if (!path.length) return
    const firstBad = path.findLast((n) => Math.abs(balance(n)) > 1)
    rec.add('return', 'حالا همان مسیر را از پایین به بالا برمی‌گردیم و تعادل هر گره را بررسی می‌کنیم.', {
      marks: marksOf(path),
      ask: {
        kind: 'choice',
        prompt: 'آیا بعد از این تغییر، گره‌ای در درخت نامتوازن شده است؟',
        options: ['بله، چرخش لازم است', 'نه، هنوز متوازن است'],
        answer: firstBad ? 0 : 1,
        explain: firstBad
          ? 'دست‌کم یک گره هست که اختلاف ارتفاع چپ و راستش 2 شده؛ پس چرخش لازم است.'
          : 'اختلاف ارتفاع چپ و راست در هیچ گره‌ای بیشتر از 1 نیست؛ پس چرخش لازم نیست.',
      },
    })
    for (let i = path.length - 1; i >= 0; i--) {
      const node = path[i]
      const parent = path[i - 1]
      const bf = balance(node)
      const v = num(node.value)
      const above = path.slice(0, i)
      if (Math.abs(bf) <= 1) {
        rec.add('bf ok', `ضریب تعادل ${v} برابر ${num(bf)} است؛ این گره متوازن است.`, {
          marks: marksOf(above, { [node.id]: 'active' }),
        })
        continue
      }
      const leftHeavy = bf > 0
      const child = (leftHeavy ? node.left : node.right)!
      const inner = leftHeavy ? balance(child) < 0 : balance(child) > 0
      const kind = leftHeavy ? (inner ? 'LR' : 'LL') : inner ? 'RL' : 'RR'
      const marks = marksOf(above, { [node.id]: 'bad', [child.id]: 'active' })
      rec.add(
        leftHeavy ? 'bf left-heavy' : 'bf right-heavy',
        `ضریب تعادل ${v} برابر ${num(bf)} است؛ سمت ${leftHeavy ? 'چپ' : 'راست'} زیادی بلند شده و باید بچرخد.`,
        {
          marks,
          ask: {
            kind: 'node',
            prompt: 'از پایین به بالا، اولین گرهٔ نامتوازن کدام است؟ روی آن کلیک کن.',
            answer: node.id,
          },
        },
      )
      const ask: Ask = {
        kind: 'choice',
        prompt: `${num(node.value)} نامتوازن است. کدام حالت است؟`,
        focus: node.id,
        options: [
          'LL: یک چرخش به راست',
          'RR: یک چرخش به چپ',
          'LR: اول چرخش به چپ، بعد به راست',
          'RL: اول چرخش به راست، بعد به چپ',
        ],
        answer: ['LL', 'RR', 'LR', 'RL'].indexOf(kind),
        explain: `سنگینی ${v} سمت ${leftHeavy ? 'چپ' : 'راست'} است و فرزندش ${num(child.value)} ${
          inner ? `برعکس، سمت ${leftHeavy ? 'راست' : 'چپ'} سنگین است` : 'خلاف آن سنگین نیست'
        }؛ پس حالت ${num(kind)} است.`,
      }
      if (inner) {
        const up = this.rotate(node, child, leftHeavy ? 'left' : 'right')
        rec.add(
          leftHeavy ? 'lr' : 'rl',
          `حالت ${num(kind)}: اول ${num(child.value)} را به ${leftHeavy ? 'چپ' : 'راست'} می‌چرخانیم؛ ${num(up.value)} جای آن را می‌گیرد.`,
          { marks: marksOf(above, { [node.id]: 'bad', [child.id]: 'active', [up.id]: 'target' }), ask },
        )
      }
      const up = this.rotate(parent, node, leftHeavy ? 'right' : 'left')
      rec.add(
        leftHeavy ? 'right' : 'left',
        `${inner ? 'حالا' : `حالت ${num(kind)}:`} ${v} را به ${leftHeavy ? 'راست' : 'چپ'} می‌چرخانیم؛ ${num(up.value)} بالا می‌آید و تعادل برمی‌گردد.`,
        { marks: marksOf(above, { [node.id]: 'active', [up.id]: 'done' }), ask: inner ? undefined : ask },
      )
    }
  }
}

export function search(tree: Tree, key: number): Result {
  const ed = new Editor(tree, searchTreeCode.search, key)
  const node = ed.descend('side-or-here')
  if (node) {
    ed.rec.add('eq', `${num(key)} پیدا شد! ${num(ed.path.length + 1)} مقایسه لازم بود.`, {
      marks: marksOf(ed.path, { [node.id]: 'done' }),
      ask: ed.sideAsk('side-or-here', node, 2),
    })
  } else {
    ed.rec.add('miss', `به جای خالی رسیدیم؛ ${num(key)} در درخت نیست.`, { marks: marksOf(ed.path) })
  }
  return ed.result
}

export function insert(tree: Tree, key: number, variant: Variant): Result {
  const ed = new Editor(tree, searchTreeCode[variant].insert, key)
  const existing = ed.descend(variant === 'bst' ? 'side' : 'none')
  if (existing) {
    ed.rec.add('dup', `${num(key)} از قبل در درخت هست؛ مقدار تکراری اضافه نمی‌کنیم.`, {
      marks: marksOf(ed.path, { [existing.id]: 'bad' }),
    })
    return ed.result
  }
  const node = createNode(key)
  const parent = ed.path.at(-1)
  if (!parent) ed.root = node
  else if (key < parent.value) parent.left = node
  else parent.right = node
  ed.rec.add(
    'new',
    parent
      ? `جای خالی پیدا شد؛ ${num(key)} فرزند ${key < parent.value ? 'چپ' : 'راست'} ${num(parent.value)} می‌شود.`
      : `درخت خالی است؛ ${num(key)} ریشه می‌شود.`,
    { marks: marksOf(ed.path, { [node.id]: 'done' }) },
  )
  if (variant === 'avl') {
    ed.rebalance()
    ed.rec.add('', `درج ${num(key)} تمام شد و درخت متوازن است.`, { marks: { [node.id]: 'done' } })
  }
  return ed.result
}

export function remove(tree: Tree, key: number, variant: Variant): Result {
  const ed = new Editor(tree, searchTreeCode[variant].delete, key)
  const { rec, path } = ed
  const asks = variant === 'bst'
  const node = ed.descend(asks ? 'side-or-here' : 'none')
  if (!node) {
    rec.add('miss', `${num(key)} در درخت نیست؛ چیزی حذف نمی‌شود.`, { marks: marksOf(path) })
    return ed.result
  }
  const v = num(key)
  const childCount = Number(!!node.left) + Number(!!node.right)
  const tag = childCount === 2 ? 'two' : node.left ? 'one-left' : 'one-right'
  const caseText = [
    `${v} برگ است؛ مستقیم حذف می‌شود.`,
    `${v} یک فرزند دارد؛ همان فرزند جایش را می‌گیرد.`,
    `${v} دو فرزند دارد؛ باید مقدار جانشینش را به جای آن بگذاریم.`,
  ][childCount]
  rec.add(tag, `${v} پیدا شد. ${caseText}`, {
    marks: marksOf(path, { [node.id]: 'bad' }),
    ask: asks ? ed.sideAsk('side-or-here', node, 2) : undefined,
  })

  if (childCount < 2) {
    const child = node.left ?? node.right
    ed.replace(path.at(-1), node, child)
    rec.add(tag, child ? `${v} حذف شد و ${num(child.value)} به جای آن وصل شد.` : `${v} حذف شد.`, {
      marks: marksOf(path, child ? { [child.id]: 'done' } : {}),
      ask: asks
        ? {
            kind: 'choice',
            prompt: `برای حذف ${v} چه می‌کنیم؟`,
            focus: node.id,
            options: ['مستقیم حذفش می‌کنیم', 'تنها فرزندش جای آن را می‌گیرد', 'جانشین میان‌ترتیب جای آن را می‌گیرد'],
            answer: childCount,
          }
        : undefined,
    })
  } else {
    const above = [...path]
    path.push(node)
    let succ = node.right!
    while (succ.left) {
      rec.add('succ', `یک بار به راست رفتیم؛ حالا تا جایی که می‌شود به چپ می‌رویم. ${num(succ.value)} هنوز فرزند چپ دارد.`, {
        marks: marksOf(above, { [node.id]: 'bad', [succ.id]: 'active' }),
      })
      path.push(succ)
      succ = succ.left
    }
    rec.add('succ', `${num(succ.value)} کوچک‌ترین مقدار زیردرخت راست است؛ یعنی جانشین ${v}.`, {
      marks: marksOf(above, { [node.id]: 'bad', [succ.id]: 'target' }),
      ask: asks
        ? {
            kind: 'node',
            prompt: `${v} دو فرزند دارد. جانشین میان‌ترتیب آن کدام گره است؟ روی آن کلیک کن.`,
            focus: node.id,
            answer: succ.id,
          }
        : undefined,
    })
    node.value = succ.value
    rec.add('copy', `مقدار ${num(succ.value)} را در گرهٔ ${v} کپی می‌کنیم. حالا این مقدار دو جا هست.`, {
      marks: marksOf(above, { [node.id]: 'done', [succ.id]: 'bad' }),
    })
    ed.replace(path.at(-1), succ, succ.right)
    rec.add('remove', `گرهٔ اضافی ${num(succ.value)} را حذف می‌کنیم؛ این گره فرزند چپ ندارد، پس حذفش ساده است.`, {
      marks: marksOf(above, { [node.id]: 'done' }),
    })
  }
  if (variant === 'avl') {
    ed.rebalance()
    rec.add('', `حذف ${v} تمام شد و درخت متوازن است.`)
  }
  return ed.result
}

export const buildTree = (values: number[], variant: Variant): Tree =>
  values.reduce<Tree>((t, v) => insert(t, v, variant).tree, null)

export const has = (tree: Tree, key: number) => nodesOf(tree).some((n) => n.value === key)
