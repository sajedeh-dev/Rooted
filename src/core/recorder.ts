import { cloneTree } from './tree'
import type { CodeLine, Run, Step, Tree } from './types'

/** هر خط می‌تواند با ‎#@tag‎ برچسب بخورد تا قدم‌ها بدون شمارهٔ خط به آن اشاره کنند */
export const parseCode = (source: string): CodeLine[] =>
  source
    .trim()
    .split('\n')
    .map((line) => {
      const [text, tags = ''] = line.split('#@')
      return { text: text.trimEnd(), tags: tags.split(' ').filter(Boolean) }
    })

export class Recorder {
  readonly steps: Step[] = []
  constructor(
    private readonly code: CodeLine[],
    private readonly snapshot: () => Tree,
  ) {}

  add(tags: string, message: string, extra: Partial<Omit<Step, 'tree' | 'tags' | 'message'>> = {}) {
    this.steps.push({ tree: cloneTree(this.snapshot()), marks: {}, tags, message, ...extra })
  }

  get run(): Run {
    return { code: this.code, steps: this.steps }
  }
}

export const idleRun = (tree: Tree, code: CodeLine[], message: string, aux?: Step['aux']): Run => ({
  code,
  steps: [{ tree: cloneTree(tree), marks: {}, tags: '', message, aux }],
})
