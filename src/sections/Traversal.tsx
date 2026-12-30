import { useState } from 'react'
import { parseLevelOrder } from '../core/parse'
import { orderNames, traversalCode, traverse, type Order } from '../core/traversal'
import { idleRun } from '../core/recorder'
import { randomTree } from '../core/tree'
import type { TreeNode } from '../core/types'
import { lessons } from '../lessons'
import { CustomInput, ModeSwitch, Segmented } from '../ui/controls'
import { Icon } from '../ui/Icon'
import { LessonIntro, LessonNotes } from '../ui/Lesson'
import { Player } from '../ui/Player'

const orders = Object.entries(orderNames) as [Order, string][]
const idle = (root: TreeNode, order: Order) =>
  idleRun(root, traversalCode[order], `درخت آماده است. دکمهٔ شروع را بزن تا پیمایش ${orderNames[order]} را ببینی.`)

export function Traversal() {
  const [root, setRoot] = useState(() => randomTree())
  const [order, setOrder] = useState<Order>('pre')
  const [practice, setPractice] = useState(false)
  const [run, setRun] = useState(() => idle(root, order))

  const show = (tree: TreeNode, next: Order, quiz: boolean) => {
    setRoot(tree)
    setOrder(next)
    setPractice(quiz)
    setRun(quiz ? traverse(tree, next) : idle(tree, next))
  }

  return (
    <>
      <LessonIntro lesson={lessons.traversal} />
      <div className="workbench wrap">
        <div className="toolbar">
          <ModeSwitch practice={practice} onChange={(p) => show(root, order, p)} />
          <Segmented label="نوع پیمایش" value={order} options={orders} onChange={(o) => show(root, o, practice)} />
          {!practice && (
            <button className="primary" onClick={() => setRun(traverse(root, order))}>
              شروع پیمایش
            </button>
          )}
          <button onClick={() => show(randomTree(), order, practice)}>
            <Icon name="shuffle" />
            درخت تصادفی
          </button>
          <CustomInput
            label="سطح به سطح؛ خط تیره یعنی جای خالی"
            placeholder="1 2 3 - 4"
            parse={parseLevelOrder}
            onSubmit={(t) => show(t, order, practice)}
          />
        </div>
        <Player run={run} practice={practice} onNewQuestion={() => show(randomTree(), order, true)} />
      </div>
      <LessonNotes lesson={lessons.traversal} />
    </>
  )
}
