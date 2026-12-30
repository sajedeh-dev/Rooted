import { useEffect, useRef, type ReactNode } from 'react'
import type { CodeLine } from '../core/types'

const token =
  /\b(?<keyword>def|if|elif|else|while|for|in|return|break|not|and|is|None|True|from|import|lambda)\b|\b(?<call>[a-z_]\w*)(?=\()|\b(?<number>\d+)\b/g

function paint(text: string): ReactNode[] {
  const out: ReactNode[] = []
  let end = 0
  for (const m of text.matchAll(token)) {
    const kind = Object.entries(m.groups!).find(([, v]) => v)![0]
    out.push(
      text.slice(end, m.index),
      <span key={m.index} className={`tok-${kind}`}>
        {m[0]}
      </span>,
    )
    end = m.index + m[0].length
  }
  return [...out, text.slice(end)]
}

export function CodePanel({ code, tags }: { code: CodeLine[]; tags: string }) {
  const active = tags.split(' ')
  const box = useRef<HTMLPreElement>(null)
  // آخرین خط فعال را در دید نگه می‌دارد، بدون اسکرول خود صفحه
  useEffect(() => {
    const pre = box.current!
    const line = [...pre.querySelectorAll('.is-current')].at(-1)
    if (!line) return
    const a = line.getBoundingClientRect()
    const b = pre.getBoundingClientRect()
    if (a.top < b.top || a.bottom > b.top + pre.clientHeight) pre.scrollTop += a.top - b.top - pre.clientHeight / 2
  }, [code, tags])
  return (
    <section className="panel">
      <h3>کد پایتون</h3>
      <pre ref={box} className="code" dir="ltr" tabIndex={0} aria-label="کد الگوریتم">
        {code.map((line, i) => (
          <code key={i} className={line.tags.some((t) => active.includes(t)) ? 'line is-current' : 'line'}>
            {paint(line.text)}
            {'\n'}
          </code>
        ))}
      </pre>
    </section>
  )
}
