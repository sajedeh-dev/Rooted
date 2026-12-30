import { useMemo, useState } from 'react'
import { describe, makeTask, type NodeInfo, type Task } from '../core/basics'
import { parseLevelOrder } from '../core/parse'
import { num, randomTree } from '../core/tree'
import type { Marks, TreeNode } from '../core/types'
import { lessons } from '../lessons'
import { CustomInput, ModeSwitch } from '../ui/controls'
import { Icon } from '../ui/Icon'
import { LessonIntro, LessonNotes } from '../ui/Lesson'
import { TreeCanvas } from '../ui/TreeCanvas'

const list = (nodes: TreeNode[]) => (nodes.length ? nodes.map((n) => num(n.value)).join('، ') : 'ندارد')

function NodeCard({ info }: { info: NodeInfo }) {
  const kind = [!info.parent && 'ریشه', !info.children.length && 'برگ'].filter(Boolean).join(' و ') || 'گرهٔ میانی'
  const rows: [string, string | number][] = [
    ['نوع', kind],
    ['پدر', info.parent ? num(info.parent.value) : 'ندارد'],
    ['فرزندان', list(info.children)],
    ['همزاد', info.sibling ? num(info.sibling.value) : 'ندارد'],
    ['اجداد', list(info.ancestors)],
    ['نوادگان', list(info.descendants)],
    ['عمق', info.depth],
    ['ارتفاع', info.height],
  ]
  return (
    <section className="panel">
      <h3>گرهٔ {info.node.value}</h3>
      <dl className="facts">
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

function Explore({ root }: { root: TreeNode }) {
  const infos = useMemo(() => describe(root), [root])
  const [id, setId] = useState(root.id)
  const info = infos.find((i) => i.node.id === id)!
  const marks: Marks = { [id]: 'active' }
  for (const n of info.ancestors) marks[n.id] = 'path'
  for (const n of info.descendants) marks[n.id] = 'done'
  return (
    <div className="stage">
      <div className="stage-main">
        <TreeCanvas tree={root} marks={marks} onNodeClick={setId} />
        <div className="message" aria-live="polite">
          <p>گرهٔ {num(info.node.value)} انتخاب شده است. مسیر تا ریشه آبی و زیردرختش سبز است.</p>
        </div>
      </div>
      <aside className="side">
        <NodeCard info={info} />
      </aside>
    </div>
  )
}

function Quiz({ root, onNewTree }: { root: TreeNode; onNewTree: () => void }) {
  const [task, setTask] = useState<Task>(() => makeTask(root))
  const [chosen, setChosen] = useState<number[]>([])
  const [checked, setChecked] = useState(false)
  const [score, setScore] = useState({ right: 0, answered: 0 })
  const correct = chosen.length === task.answer.length && chosen.every((id) => task.answer.includes(id))

  const marks: Marks = {}
  if (checked) {
    for (const id of chosen) marks[id] = 'bad'
    for (const id of task.answer) marks[id] = chosen.includes(id) ? 'done' : 'target'
  } else for (const id of chosen) marks[id] = 'active'

  return (
    <div className="stage">
      <div className="stage-main">
        <TreeCanvas
          tree={root}
          marks={marks}
          onNodeClick={
            checked
              ? undefined
              : (id) => setChosen(chosen.includes(id) ? chosen.filter((c) => c !== id) : [...chosen, id])
          }
        />
        <div className={`message ${checked ? (correct ? 'is-right' : 'is-wrong') : 'is-question'}`} aria-live="polite">
          <Icon name={checked ? (correct ? 'check' : 'cross') : 'ask'} />
          <p>
            {checked ? (
              <>
                <strong className={correct ? 'good' : 'wrong'}>{correct ? 'درست است.' : 'درست نبود.'}</strong>{' '}
                {task.explain}
              </>
            ) : (
              task.prompt
            )}
          </p>
        </div>
        <div className="player">
          {checked ? (
            <button
              className="primary"
              onClick={() => {
                setTask(makeTask(root, task.prompt))
                setChosen([])
                setChecked(false)
              }}
            >
              سؤال بعدی
            </button>
          ) : (
            <button
              className="primary"
              disabled={!chosen.length}
              onClick={() => {
                setChecked(true)
                setScore({ right: score.right + Number(correct), answered: score.answered + 1 })
              }}
            >
              بررسی جواب
            </button>
          )}
          <button onClick={onNewTree}>
            <Icon name="shuffle" />
            درخت تازه
          </button>
          <span className="score">
            {score.right} درست از {score.answered} جواب
          </span>
        </div>
      </div>
      <aside className="side">
        <section className="panel">
          <h3>راهنما</h3>
          <p className="hint">
            روی گره‌ها کلیک کن تا انتخاب شوند و بعد «بررسی جواب» را بزن. بعد از بررسی، سبز یعنی درست، قرمز یعنی اشتباه و
            بنفش یعنی جا افتاده.
          </p>
        </section>
      </aside>
    </div>
  )
}

export function Basics() {
  const [root, setRoot] = useState(() => randomTree())
  const [practice, setPractice] = useState(false)
  const renew = () => setRoot(randomTree())
  return (
    <>
      <LessonIntro lesson={lessons.basics} />
      <div className="workbench wrap">
        <div className="toolbar">
          <ModeSwitch practice={practice} onChange={setPractice} />
          {!practice && (
            <button onClick={renew}>
              <Icon name="shuffle" />
              درخت تصادفی
            </button>
          )}
          <CustomInput
            label="سطح به سطح؛ خط تیره یعنی جای خالی"
            placeholder="1 2 3 - 4"
            parse={parseLevelOrder}
            onSubmit={setRoot}
          />
        </div>
        {practice ? <Quiz key={root.id} root={root} onNewTree={renew} /> : <Explore key={root.id} root={root} />}
      </div>
      <LessonNotes lesson={lessons.basics} />
    </>
  )
}
