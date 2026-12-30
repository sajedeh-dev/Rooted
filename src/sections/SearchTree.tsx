import { useState } from 'react'
import { MAX_NODES, parseList, parseValue } from '../core/parse'
import { idleRun } from '../core/recorder'
import { buildTree, has, insert, remove, search, searchTreeCode, type Result, type Variant } from '../core/searchTree'
import { nodesOf, pick, randomValues } from '../core/tree'
import type { Tree } from '../core/types'
import { lessons } from '../lessons'
import { CustomInput, ModeSwitch, NumberField } from '../ui/controls'
import { Icon } from '../ui/Icon'
import { LessonIntro, LessonNotes } from '../ui/Lesson'
import { Player } from '../ui/Player'

const samples = { bst: [50, 30, 70, 20, 40, 60, 80, 65], avl: [50, 30, 70, 20, 40, 60, 80, 10] }

const idle = (tree: Tree, variant: Variant): Result => ({
  tree,
  run: idleRun(
    tree,
    searchTreeCode[variant].insert,
    'در کادر بالا یک عدد بنویس و درج، حذف یا جستجو را بزن. اگر روی گره‌ای کلیک کنی، عددش خودکار در کادر می‌آید.',
  ),
})

const rotates = (r: Result) => r.run.steps.some((s) => ['left', 'right'].includes(s.tags))

/** تمرین تصادفی؛ در AVL بیشتر سراغ حالت‌هایی می‌رود که چرخش دارند */
function randomExercise(variant: Variant): Result {
  const tree = buildTree(randomValues(pick([7, 8, 9])), variant)
  const present = nodesOf(tree).map((n) => n.value)
  const fresh = randomValues(60).filter((v) => !has(tree, v))
  if (variant === 'bst') {
    return pick([
      () => search(tree, pick(present)),
      () => insert(tree, pick(fresh), variant),
      () => remove(tree, pick(present), variant),
    ])()
  }
  const all = [...fresh.map((v) => insert(tree, v, variant)), ...present.map((v) => remove(tree, v, variant))]
  const interesting = all.filter(rotates)
  return pick(interesting.length && Math.random() < 0.8 ? interesting : all)
}

export function SearchTree({ variant }: { variant: Variant }) {
  const [state, setState] = useState(() => idle(buildTree(samples[variant], variant), variant))
  const [practice, setPractice] = useState(false)
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const lesson = lessons[variant]

  const operate = (kind: 'insert' | 'remove' | 'search') => {
    const parsed = parseValue(text)
    if (!parsed.ok) return setError(parsed.error)
    if (kind === 'insert' && nodesOf(state.tree).length >= MAX_NODES)
      return setError(`حداکثر ${MAX_NODES} گره مجاز است.`)
    setError('')
    const { tree } = state
    setState(
      kind === 'search'
        ? search(tree, parsed.value)
        : (kind === 'insert' ? insert : remove)(tree, parsed.value, variant),
    )
    setText('')
  }
  const load = (values: number[]) => {
    setError('')
    setState(idle(buildTree(values, variant), variant))
  }

  return (
    <>
      <LessonIntro lesson={lesson} />
      <div className="workbench wrap">
        <div className="toolbar">
          <ModeSwitch
            practice={practice}
            onChange={(p) => {
              setPractice(p)
              setError('')
              setState(p ? randomExercise(variant) : idle(state.tree, variant))
            }}
          />
          {practice ? (
            <button onClick={() => setState(randomExercise(variant))}>
              <Icon name="shuffle" />
              تمرین تازه
            </button>
          ) : (
            <>
              <form
                className="operate"
                onSubmit={(e) => {
                  e.preventDefault()
                  operate('insert')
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
                <button type="button" onClick={() => operate('remove')}>
                  حذف
                </button>
                <button type="button" onClick={() => operate('search')}>
                  جستجو
                </button>
              </form>
              <button onClick={() => load(randomValues(9))}>
                <Icon name="shuffle" />
                درخت تصادفی
              </button>
              {variant === 'bst' && <button onClick={() => load([10, 20, 30, 40, 50, 60])}>درخت مورب</button>}
              <CustomInput
                label="عددها به ترتیب درج می‌شوند"
                placeholder="50 30 70 20"
                parse={(s) => parseList(s, true)}
                onSubmit={load}
              />
            </>
          )}
        </div>
        <Player
          run={state.run}
          practice={practice}
          showBalance={variant === 'avl'}
          onPick={(id) => {
            const node = state.run.steps.flatMap((s) => nodesOf(s.tree)).findLast((n) => n.id === id)
            if (!node || practice) return
            setText(String(node.value))
            setError('')
          }}
          onNewQuestion={() => setState(randomExercise(variant))}
        />
      </div>
      <LessonNotes lesson={lesson} />
    </>
  )
}
