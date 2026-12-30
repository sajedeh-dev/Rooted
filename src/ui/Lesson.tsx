import type { ReactNode } from 'react'

export interface LessonData {
  title: string
  intro: ReactNode
  points: { title: string; text: ReactNode }[]
  complexity?: { head: string[]; rows: string[][]; note?: string }
}

const Backdrop = () => (
  <svg className="intro-art" viewBox="0 0 420 200" aria-hidden="true">
    <path d="M210 24L110 84M210 24L310 84M110 84L60 144M110 84L160 144M310 84L260 144M310 84L360 144M60 144L34 204M60 144L86 204M360 144L386 204" />
    {[
      [210, 24],
      [110, 84],
      [310, 84],
      [60, 144],
      [160, 144],
      [260, 144],
      [360, 144],
    ].map(([x, y]) => (
      <circle key={`${x}-${y}`} cx={x} cy={y} r="17" />
    ))}
  </svg>
)

export const LessonIntro = ({ lesson }: { lesson: LessonData }) => (
  <header className="intro">
    <div className="wrap">
      <h1>{lesson.title}</h1>
      <p>{lesson.intro}</p>
      <Backdrop />
    </div>
  </header>
)

/** رنگ هر مرتبه، تا سریع و کند بودن در یک نگاه دیده شود */
const tone = (c: string) =>
  c === 'O(1)' ? 'cost cost-best' : c === 'O(log n)' ? 'cost cost-good' : c === 'O(n)' ? 'cost cost-slow' : 'cost'

export const LessonNotes = ({ lesson }: { lesson: LessonData }) => (
  <section className={`notes wrap ${lesson.complexity ? '' : 'notes-single'}`}>
    <div>
      <h2>نکته‌های کلیدی</h2>
      <dl className="points">
        {lesson.points.map((p) => (
          <div key={p.title} className={p.title === 'اشتباه رایج' ? 'is-warning' : undefined}>
            <dt>{p.title}</dt>
            <dd>{p.text}</dd>
          </div>
        ))}
      </dl>
    </div>
    {lesson.complexity && (
      <div>
        <h2>هزینهٔ عملیات</h2>
        <div className="complexity">
          <table>
            <thead>
              <tr>
                {lesson.complexity.head.map((h) => (
                  <th key={h} scope="col">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {lesson.complexity.rows.map(([name, ...cells]) => (
                <tr key={name}>
                  <th scope="row">{name}</th>
                  {cells.map((c, i) => (
                    <td key={i}>
                      <bdi dir="ltr" className={tone(c)}>
                        {c}
                      </bdi>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {lesson.complexity.note && <p className="hint">{lesson.complexity.note}</p>}
        </div>
      </div>
    )}
  </section>
)
