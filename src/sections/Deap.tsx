import { useState } from 'react'
import {
  buildDeap,
  deapAux,
  deapCode,
  deapExtract,
  deapInsert,
  deapToTree,
  type DeapItem,
  type DeapResult,
} from '../core/deap'
import { MAX_NODES, parseList, parseValue } from '../core/parse'
import { idleRun } from '../core/recorder'
import { pick, randomValues } from '../core/tree'
import { lessons } from '../lessons'
import { CustomInput, ModeSwitch, NumberField } from '../ui/controls'
import { Icon } from '../ui/Icon'
import { LessonIntro, LessonNotes } from '../ui/Lesson'
import { Player } from '../ui/Player'

const idle = (deap: DeapItem[]): DeapResult => ({
  deap,
  run: idleRun(
    deapToTree(deap),
    deapCode.insert,
    'سمت چپ هرم کمینه و سمت راست هرم بیشینه است. در کادر بالا یک عدد بنویس و «درج» را بزن، یا یکی از دو سر را بردار.',
    deapAux(deap),
  ),
})

const randomExercise = (): DeapResult => {
  const deap = buildDeap(randomValues(pick([7, 8, 9, 10, 11])))
  return pick([
    () => deapInsert(deap, pick(randomValues(20))),
    () => deapExtract(deap, 'min'),
    () => deapExtract(deap, 'max'),
  ])()
}

export function Deap() {
  const [state, setState] = useState(() => idle(buildDeap([5, 45, 10, 8, 25, 40, 15, 19, 9, 30])))
  const [practice, setPractice] = useState(false)
  const [text, setText] = useState('')
  const [error, setError] = useState('')

  const show = (next: DeapResult) => {
    setError('')
    setState(next)
  }

  return (
    <>
      <LessonIntro lesson={lessons.deap} />
      <div className="workbench wrap">
        <div className="toolbar">
          <ModeSwitch
            practice={practice}
            onChange={(p) => {
              setPractice(p)
              show(p ? randomExercise() : idle(state.deap))
            }}
          />
          {practice ? (
            <button onClick={() => show(randomExercise())}>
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
                  if (state.deap.length >= MAX_NODES) return setError(`حداکثر ${MAX_NODES} گره مجاز است.`)
                  show(deapInsert(state.deap, r.value))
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
                <button type="button" onClick={() => show(deapExtract(state.deap, 'min'))}>
                  حذف کمینه
                </button>
                <button type="button" onClick={() => show(deapExtract(state.deap, 'max'))}>
                  حذف بیشینه
                </button>
              </form>
              <button onClick={() => show(idle(buildDeap(randomValues(10))))}>
                <Icon name="shuffle" />
                Deap تصادفی
              </button>
              <CustomInput
                label="عددها به ترتیب درج می‌شوند"
                placeholder="5 45 10 8 25"
                parse={(s) => parseList(s, false)}
                onSubmit={(values) => show(idle(buildDeap(values)))}
              />
            </>
          )}
        </div>
        <Player
          run={state.run}
          practice={practice}
          fixedEdges
          sideLabels={['هرم کمینه', 'هرم بیشینه']}
          onNewQuestion={() => show(randomExercise())}
        />
      </div>
      <LessonNotes lesson={lessons.deap} />
    </>
  )
}
