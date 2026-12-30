import { useEffect, useState, type ReactNode } from 'react'
import { Basics } from './sections/Basics'
import { Deap } from './sections/Deap'
import { Heap } from './sections/Heap'
import { SearchTree } from './sections/SearchTree'
import { Traversal } from './sections/Traversal'
import { Icon } from './ui/Icon'

const sections: { id: string; label: string; view: ReactNode }[] = [
  { id: 'basics', label: 'مفاهیم پایه', view: <Basics /> },
  { id: 'traversal', label: 'پیمایش', view: <Traversal /> },
  { id: 'bst', label: 'BST', view: <SearchTree key="bst" variant="bst" /> },
  { id: 'avl', label: 'AVL', view: <SearchTree key="avl" variant="avl" /> },
  { id: 'heap', label: 'هرم', view: <Heap /> },
  { id: 'deap', label: 'Deap', view: <Deap /> },
]

const current = () => sections.find((s) => `#${s.id}` === location.hash) ?? sections[0]

export function App() {
  const [section, setSection] = useState(current)
  useEffect(() => {
    const onHash = () => {
      setSection(current())
      scrollTo(0, 0)
    }
    addEventListener('hashchange', onHash)
    return () => removeEventListener('hashchange', onHash)
  }, [])

  const next = sections[sections.indexOf(section) + 1]

  return (
    <>
      <div className="topbar">
        <div className="wrap">
          <a className="brand" href="#basics">
            <svg viewBox="0 0 32 32" aria-hidden="true">
              <path d="M16 8L8 24M16 8l8 16" />
              <circle cx="16" cy="8" r="5.500" />
              <circle cx="8" cy="24" r="4.500" />
              <circle cx="24" cy="24" r="4.500" />
            </svg>
            Rooted
          </a>
          <nav aria-label="مسیر یادگیری">
            <ol className="route">
              {sections.map((s, i) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} aria-current={s === section ? 'page' : undefined}>
                    <span className="stop">{i + 1}</span>
                    {s.label}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </div>
      </div>
      <main>
        {section.view}
        {next && (
          <p className="wrap next-topic">
            <a href={`#${next.id}`}>
              مبحث بعدی: {next.label}
              <Icon name="next" />
            </a>
          </p>
        )}
      </main>
    </>
  )
}
