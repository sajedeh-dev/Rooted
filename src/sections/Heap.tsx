import { useState } from 'react'
import {
  heapAux,
  heapBuild,
  heapCode,
  heapExtract,
  heapInsert,
  heapToTree,
  toItems,
  type HeapItem,
  type HeapKind,
  type HeapResult,
} from '../core/heap'
import { MAX_NODES, parseList, parseValue } from '../core/parse'
import { idleRun } from '../core/recorder'
import { pick, randomValues } from '../core/tree'
import { lessons } from '../lessons'
import { CustomInput, ModeSwitch, NumberField, Segmented } from '../ui/controls'
import { Icon } from '../ui/Icon'
import { LessonIntro, LessonNotes } from '../ui/Lesson'
import { Player } from '../ui/Player'

const idle = (heap: HeapItem[], kind: HeapKind): HeapResult => ({
  heap,
  run: idleRun(
    heapToTree(heap),
    heapCode[kind].insert,
    'هرم آماده است. در کادر بالا یک عدد بنویس و «درج» را بزن، یا ریشه را بردار.',
    heapAux(heap),
  ),
})
const ready = (values: number[], kind: HeapKind) => idle(heapBuild(toItems(values), kind).heap, kind)

const randomExercise = (kind: HeapKind): HeapResult => {
  const heap = heapBuild(toItems(randomValues(pick([7, 8, 9]))), kind).heap
  return pick([
    () => heapInsert(heap, pick(randomValues(20)), kind),
    () => heapExtract(heap, kind),
    () => heapBuild(toItems(randomValues(7)), kind),
  ])()
}

export function Heap() {
  const [kind, setKind] = useState<HeapKind>('max')
  const [state, setState] = useState(() => ready([80, 50, 70, 20, 40, 60, 30], 'max'))
  const [practice, setPractice] = useState(false)
  const [text, setText] = useState('')
  const [error, setError] = useState('')

  const show = (next: HeapResult) => {
    setError('')
    setState(next)
  }

  return (
    <>
      <LessonIntro lesson={lessons.heap} />
      <div className="workbench wrap">
        <div className="toolbar">
          <ModeSwitch
            practice={practice}
            onChange={(p) => {
              setPractice(p)
              show(p ? randomExercise(kind) : idle(state.heap, kind))
            }}
          />
          <Segmented
            label="نوع هرم"
            value={kind}
            options={[
              ['max', 'هرم بیشینه'],
              ['min', 'هرم کمینه'],
            ]}
            onChange={(k) => {
              setKind(k)
              show(
                practice
                  ? randomExercise(k)
                  : ready(
                      state.heap.map((x) => x.value),
                      k,
                    ),
              )
            }}
          />
          {practice ? (
            <button onClick={() => show(randomExercise(kind))}>
              <Icon name="shuffle" />
              تمرین تازه
            </button>
          ) : (
            <>
              <form
                className="operate"
                onSubmit={(e) => {
                  e.preventDefault()
                  const r = parseValue(text)
                  if (!r.ok) return setError(r.error)
                  if (state.heap.length >= MAX_NODES) return setError(`حداکثر ${MAX_NODES} گره مجاز است.`)
                  show(heapInsert(state.heap, r.value, kind))
                  setText('')
                }}
              >
                <NumberField
                  value={text}
                  error={error}
                  onChange={(v) => {
                    setText(v)
                    setError('')
                  }}
                />
                <button type="submit" className="primary">
                  درج
                </button>
                <button type="button" onClick={() => show(heapExtract(state.heap, kind))}>
                  برداشتن ریشه
                </button>
              </form>
              <button onClick={() => show(heapBuild(toItems(randomValues(9)), kind))}>
                <Icon name="shuffle" />
                ساخت از آرایهٔ تصادفی
              </button>
              <CustomInput
                label="آرایهٔ اولیه"
                placeholder="4 10 3 5 1"
                parse={(s) => parseList(s, false)}
                onSubmit={(values) => show(heapBuild(toItems(values), kind))}
              />
            </>
          )}
        </div>
        <Player run={state.run} practice={practice} fixedEdges onNewQuestion={() => show(randomExercise(kind))} />
      </div>
      <LessonNotes lesson={lessons.heap} />
    </>
  )
}
