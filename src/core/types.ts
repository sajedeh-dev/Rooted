export interface TreeNode {
  id: number
  value: number
  /** متن جایگزین مقدار؛ رشتهٔ خالی یعنی گرهٔ خالی */
  label?: string
  left: TreeNode | null
  right: TreeNode | null
}

export type Tree = TreeNode | null

/** نقش بصری هر گره در یک قدم */
export type Mark = 'active' | 'path' | 'done' | 'target' | 'bad'
export type Marks = Record<number, Mark>

interface AskBase {
  prompt: string
  /** گره‌ای که سؤال درباره‌اش است */
  focus?: number
  /** اگر پیام خود قدم برای توضیح جواب کافی نباشد */
  explain?: string
}

/** سؤالی که در حالت تمرین، پیش از نمایش قدم پرسیده می‌شود */
export type Ask =
  | (AskBase & { kind: 'node'; answer: number })
  | (AskBase & { kind: 'choice'; options: string[]; answer: number })

export interface Aux {
  kind: 'stack' | 'queue' | 'array'
  items: { id: number; label: string }[]
  title?: string
  hint?: string
  /** شمارهٔ اولین خانهٔ آرایه */
  start?: number
}

export interface Step {
  tree: Tree
  marks: Marks
  /** برچسب خط‌های کد، جداشده با فاصله */
  tags: string
  message: string
  aux?: Aux
  output?: number[]
  /** خط‌چین بین دو گرهٔ مرتبط که یال ندارند */
  link?: [number, number]
  ask?: Ask
}

export interface CodeLine {
  text: string
  tags: string[]
}

/** اجرای کامل یک الگوریتم: رابط کاربری فقط همین را پخش می‌کند */
export interface Run {
  code: CodeLine[]
  steps: Step[]
}
