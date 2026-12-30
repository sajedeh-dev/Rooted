import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { GAP_Y, layoutTree, PAD, RADIUS, type Point } from '../core/layout'
import { balance, height, nodesOf } from '../core/tree'
import type { Marks, Tree } from '../core/types'

type Points = Record<number, Point>
const DURATION = 380
/** جا برای نوشتهٔ عمق در کناره‌ها */
const GUTTER = 28

/** جای گره‌ها را نرم به مقصد می‌برد؛ گره‌های تازه مستقیم سر جایشان ظاهر می‌شوند */
function useTween(target: Points): Points {
  const [points, setPoints] = useState(target)
  const current = useRef(target)
  useEffect(() => {
    const from = current.current
    const apply = (p: Points) => {
      current.current = p
      setPoints(p)
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      apply(target)
      return
    }
    const start = performance.now()
    let frame = 0
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / DURATION))
      const e = 1 - (1 - t) ** 3
      const next: Points = {}
      for (const [id, to] of Object.entries(target)) {
        const a = from[+id] ?? to
        next[+id] = { x: a.x + (to.x - a.x) * e, y: a.y + (to.y - a.y) * e }
      }
      apply(next)
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    // در تب پنهان requestAnimationFrame اجرا نمی‌شود
    const settle = setTimeout(() => apply(target), DURATION + 80)
    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(settle)
    }
  }, [target])
  return points
}

interface Props {
  tree: Tree
  marks: Marks
  showBalance?: boolean
  /** در هرم، یال‌ها ثابت‌اند و فقط مقدارها جابه‌جا می‌شوند */
  fixedEdges?: boolean
  link?: [number, number]
  /** نام زیردرخت چپ و راست ریشه */
  sideLabels?: [string, string]
  onNodeClick?: (id: number) => void
}

export function TreeCanvas({ tree, marks, showBalance, fixedEdges, link, sideLabels, onNodeClick }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: 640, height: 380 })
  useLayoutEffect(() => {
    const el = box.current!
    const read = () => setSize({ width: el.clientWidth || 640, height: el.clientHeight || 380 })
    read()
    const observer = new ResizeObserver(read)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const layout = useMemo(() => layoutTree(tree), [tree])
  const points = useTween(layout.points)
  const at = (id: number) => points[id] ?? layout.points[id]
  const edgeAt = (id: number) => (fixedEdges ? layout.points[id] : at(id))
  const w = Math.max(size.width, layout.width + GUTTER * 2)
  const h = Math.max(size.height, layout.height)
  const left = (layout.width - w) / 2
  const levels = tree ? Array.from({ length: height(tree) + 1 }, (_, d) => PAD + d * GAP_Y) : []
  const nodes = nodesOf(tree)
  // برچسب فرزند چپ سمت چپ می‌نشیند تا روی یال پدرش نیفتد
  const leftChildren = new Set(nodes.map((n) => n.left?.id))

  const filled = nodes.filter((n) => n.label !== '').length
  const summary = !tree
    ? 'درخت خالی'
    : `درخت با ${filled} گره${tree.label === '' ? '، با ریشهٔ خالی' : ` و ریشهٔ ${tree.value}`}`

  return (
    <div className="canvas" ref={box}>
      {!tree && <p className="canvas-empty">درخت خالی است. یک عدد درج کن یا درخت تصادفی بساز.</p>}
      <svg viewBox={`${left} 0 ${w} ${h}`} role={onNodeClick ? 'group' : 'img'} aria-label={summary}>
        {levels.map((y, depth) => (
          <g key={y} className="level" aria-hidden="true">
            <line x1={left} x2={left + w} y1={y} y2={y} />
            <text x={left + w - 10} y={y - 6}>
              عمق {depth}
            </text>
          </g>
        ))}
        {layout.edges.map(({ from, to }) => {
          const a = edgeAt(from)
          const b = edgeAt(to)
          const lit = marks[from] && marks[to] && marks[from] !== 'done' && marks[to] !== 'done'
          return (
            <line
              key={`${from}-${to}`}
              className={lit ? 'edge edge-lit' : 'edge'}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
            />
          )
        })}
        {link && <line className="link" x1={at(link[0]).x} y1={at(link[0]).y} x2={at(link[1]).x} y2={at(link[1]).y} />}
        {sideLabels &&
          [tree?.left, tree?.right].map((child, i) => {
            if (!child) return null
            const p = layout.points[child.id]
            return (
              <text key={i} className="side-label" x={p.x + (i ? 30 : -30)} y={p.y - 84}>
                {sideLabels[i]}
              </text>
            )
          })}
        {nodes.map((n) => {
          const p = at(n.id)
          const bf = balance(n)
          const side = leftChildren.has(n.id) ? -1 : 1
          return (
            <g
              key={n.id}
              className={`node ${marks[n.id] ? `is-${marks[n.id]}` : ''} ${n.label === '' ? 'is-empty' : ''} ${onNodeClick ? 'is-clickable' : ''}`}
              transform={`translate(${p.x} ${p.y})`}
              {...(onNodeClick && {
                role: 'button',
                tabIndex: 0,
                'aria-label': n.label === '' ? 'گرهٔ خالی' : `گرهٔ ${n.value}`,
                onClick: () => onNodeClick(n.id),
                onKeyDown: (e: React.KeyboardEvent) => {
                  if (e.key !== 'Enter' && e.key !== ' ') return
                  e.preventDefault()
                  onNodeClick(n.id)
                },
              })}
            >
              <circle className="halo" r={RADIUS + 7} />
              <circle className="disc" r={RADIUS} />
              <text dy="0.36em">{n.label ?? n.value}</text>
              {showBalance && (
                <text
                  className={Math.abs(bf) > 1 ? 'bf bf-bad' : 'bf'}
                  x={side * (RADIUS + 3)}
                  y={-RADIUS + 5}
                  textAnchor={side < 0 ? 'end' : 'start'}
                >
                  {bf > 0 ? `+${bf}` : bf}
                </text>
              )}
            </g>
          )
        })}
      </svg>
    </div>
  )
}
