import { useEffect, useState, type CSSProperties } from 'react'
import type { Mark, Marks, Run, Step } from '../core/types'
import { AuxPanel } from './AuxPanel'
import { CodePanel } from './CodePanel'
import { Icon } from './Icon'
import { TreeCanvas } from './TreeCanvas'

export interface PlayerProps {
  run: Run
  practice: boolean
  showBalance?: boolean
  fixedEdges?: boolean
  sideLabels?: [string, string]
  onPick?: (id: number) => void
  onNewQuestion: () => void
}

const speeds = [
  { label: 'آهسته', ms: 2800 },
  { label: 'معمولی', ms: 1600 },
  { label: 'تند', ms: 700 },
]
// سرعت بین اجراها حفظ می‌شود
let lastSpeed = 1

function useArrowKeys(next: () => void, prev: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, select, textarea, pre') || e.ctrlKey || e.metaKey || e.altKey)
        return
      // صفحه راست‌به‌چپ است: جلو یعنی چپ
      if (e.key === 'ArrowLeft') next()
      else if (e.key === 'ArrowRight') prev()
      else return
      e.preventDefault()
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  })
}

const Output = ({ values }: { values: number[] }) => (
  <p className="output">
    خروجی: <span dir="ltr">{values.length ? values.join('  ') : '…'}</span>
  </p>
)

const legend: [Mark, string][] = [
  ['active', 'در حال بررسی'],
  ['path', 'مرتبط'],
  ['target', 'مقصد'],
  ['done', 'انجام‌شده'],
  ['bad', 'مشکل یا حذف'],
]

const Legend = () => (
  <ul className="legend" aria-label="معنی رنگ‌ها">
    {legend.map(([mark, text]) => (
      <li key={mark} className={`is-${mark}`}>
        {text}
      </li>
    ))}
  </ul>
)

function Watch({ run, showBalance, fixedEdges, sideLabels, onPick }: PlayerProps) {
  const last = run.steps.length - 1
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(last > 0)
  const [speed, setSpeed] = useState(lastSpeed)
  const step = run.steps[index]

  useEffect(() => {
    if (!playing) return
    if (index >= last) {
      setPlaying(false)
      return
    }
    const timer = setTimeout(() => setIndex(index + 1), speeds[speed].ms)
    return () => clearTimeout(timer)
  }, [playing, index, last, speed])

  const go = (i: number) => {
    setPlaying(false)
    setIndex(Math.min(last, Math.max(0, i)))
  }
  useArrowKeys(
    () => go(index + 1),
    () => go(index - 1),
  )

  return (
    <div className="stage">
      <div className="stage-main">
        <TreeCanvas
          tree={step.tree}
          marks={step.marks}
          link={step.link}
          sideLabels={sideLabels}
          showBalance={showBalance}
          fixedEdges={fixedEdges}
          onNodeClick={onPick}
        />
        <Legend />
        {step.output && <Output values={step.output} />}
        <div className="message" aria-live="polite">
          <p>{step.message}</p>
        </div>
        {last > 0 && (
          <div className="player">
            <button onClick={() => go(index - 1)} disabled={index === 0}>
              <Icon name="prev" />
              قبلی
            </button>
            <button
              className="primary"
              onClick={() => {
                if (index >= last) setIndex(0)
                setPlaying(!playing)
              }}
            >
              <Icon name={playing ? 'pause' : index >= last ? 'replay' : 'play'} />
              {playing ? 'توقف' : index >= last ? 'از اول' : 'پخش'}
            </button>
            <button onClick={() => go(index + 1)} disabled={index === last}>
              بعدی
              <Icon name="next" />
            </button>
            <input
              type="range"
              min={0}
              max={last}
              value={index}
              onChange={(e) => go(+e.target.value)}
              aria-label="قدم"
              style={{ '--p': `${(index / last) * 100}%` } as CSSProperties}
            />
            <span className="counter">
              قدم {index + 1} از {last + 1}
            </span>
            <select
              value={speed}
              aria-label="سرعت پخش"
              onChange={(e) => {
                lastSpeed = +e.target.value
                setSpeed(lastSpeed)
              }}
            >
              {speeds.map((s, i) => (
                <option key={s.label} value={i}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
      <aside className="side">
        <CodePanel code={run.code} tags={step.tags} />
        {step.aux && <AuxPanel aux={step.aux} marks={step.marks} />}
      </aside>
    </div>
  )
}

/** پیش از جواب، فقط چیزی را نشان بده که جواب را لو ندهد */
function questionView(run: Run, askIndex: number): Step {
  const ask = run.steps[askIndex].ask!
  const before = run.steps[Math.max(0, askIndex - 1)]
  const marks: Marks = Object.fromEntries(Object.entries(before.marks).filter(([, m]) => m === 'done'))
  if (ask.focus !== undefined) marks[ask.focus] = 'active'
  return { ...before, marks, tags: '', link: undefined, aux: before.aux?.kind === 'array' ? before.aux : undefined }
}

function Practice({ run, showBalance, fixedEdges, sideLabels, onNewQuestion }: PlayerProps) {
  const findAsk = (from: number) => run.steps.findIndex((s, i) => i >= from && s.ask)
  const total = run.steps.filter((s) => s.ask).length
  const [index, setIndex] = useState(() => (total ? findAsk(0) : run.steps.length - 1))
  const [phase, setPhase] = useState<'ask' | 'feedback' | 'end'>(total ? 'ask' : 'end')
  const [correct, setCorrect] = useState(false)
  const [results, setResults] = useState<boolean[]>([])

  const step = run.steps[index]
  const ask = step.ask
  const asking = phase === 'ask' && !!ask
  const view = asking ? questionView(run, index) : step

  const answer = (value: number) => {
    const ok = value === ask!.answer
    setCorrect(ok)
    setResults([...results, ok])
    setPhase('feedback')
  }
  const advance = () => {
    const next = findAsk(index + 1)
    setIndex(next < 0 ? run.steps.length - 1 : next)
    setPhase(next < 0 ? 'end' : 'ask')
  }

  return (
    <div className="stage">
      <div className="stage-main">
        <TreeCanvas
          tree={view.tree}
          marks={view.marks}
          link={view.link}
          sideLabels={sideLabels}
          showBalance={showBalance && !asking}
          fixedEdges={fixedEdges}
          onNodeClick={asking && ask.kind === 'node' ? answer : undefined}
        />
        <Legend />
        {view.output && <Output values={view.output} />}
        <div
          className={`message ${asking ? 'is-question' : phase === 'feedback' ? (correct ? 'is-right' : 'is-wrong') : ''}`}
          aria-live="polite"
        >
          {phase !== 'end' && <Icon name={asking ? 'ask' : correct ? 'check' : 'cross'} />}
          <p>
            {asking && ask.prompt}
            {phase === 'feedback' && (
              <>
                <strong className={correct ? 'good' : 'wrong'}>{correct ? 'درست است.' : 'درست نبود.'}</strong>{' '}
                {ask?.explain ?? step.message}
              </>
            )}
            {phase === 'end' && step.message}
          </p>
        </div>
        <div className="player">
          {asking && ask.kind === 'choice' && (
            <div className="options">
              {ask.options.map((o, i) => (
                <button key={o} onClick={() => answer(i)}>
                  {o}
                </button>
              ))}
            </div>
          )}
          {phase === 'feedback' && (
            <button className="primary" onClick={advance}>
              ادامه
            </button>
          )}
          {phase === 'end' && (
            <button className="primary" onClick={onNewQuestion}>
              {total ? 'تمرین بعدی' : 'شروع تمرین'}
            </button>
          )}
          {total > 0 && (
            <span className="score">
              <span className="dots" aria-hidden="true">
                {Array.from({ length: total }, (_, i) => (
                  <i key={i} className={i < results.length ? (results[i] ? 'is-right' : 'is-wrong') : ''} />
                ))}
              </span>
              {results.filter(Boolean).length} درست از {total} سؤال
            </span>
          )}
        </div>
      </div>
      <aside className="side">
        <CodePanel code={run.code} tags={view.tags} />
        {view.aux && <AuxPanel aux={view.aux} marks={view.marks} />}
      </aside>
    </div>
  )
}

const runKeys = new WeakMap<Run, number>()
let runCount = 0
/** هر اجرای تازه، پخش‌کننده را از نو شروع می‌کند */
const keyOf = (run: Run) => {
  if (!runKeys.has(run)) runKeys.set(run, ++runCount)
  return runKeys.get(run)
}

export const Player = (props: PlayerProps) =>
  props.practice ? <Practice key={keyOf(props.run)} {...props} /> : <Watch key={keyOf(props.run)} {...props} />
