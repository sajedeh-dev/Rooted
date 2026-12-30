import type { Aux, Marks } from '../core/types'

const titles = { stack: 'پشتهٔ فراخوانی', queue: 'صف', array: 'آرایهٔ هرم' }
const hints = {
  stack: 'بالاترین خانه، تابعی است که الان اجرا می‌شود.',
  queue: 'خروج از سمت چپ، ورود از سمت راست.',
  array: 'فرزندان خانهٔ i در خانه‌های 2i+1 و 2i+2 هستند.',
}

export function AuxPanel({ aux, marks }: { aux: Aux; marks: Marks }) {
  const items = aux.kind === 'stack' ? [...aux.items].reverse() : aux.items
  return (
    <section className="panel">
      <h3>{aux.title ?? titles[aux.kind]}</h3>
      <ol className={`cells cells-${aux.kind}`} dir="ltr">
        {items.map((item, i) => (
          <li key={item.id} className={marks[item.id] ? `is-${marks[item.id]}` : ''}>
            {item.label}
            {aux.kind === 'array' && <small>{i + (aux.start ?? 0)}</small>}
          </li>
        ))}
        {!items.length && <li className="cell-empty">خالی</li>}
      </ol>
      <p className="hint">{aux.hint ?? hints[aux.kind]}</p>
    </section>
  )
}
