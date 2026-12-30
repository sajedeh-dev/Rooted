import type { Tree } from './types'

export interface Point {
  x: number
  y: number
}
export interface Layout {
  points: Record<number, Point>
  edges: { from: number; to: number }[]
  width: number
  height: number
}

export const RADIUS = 21
const GAP_X = 50
export const GAP_Y = 74
export const PAD = 40

/** x از رتبهٔ میان‌ترتیب می‌آید؛ برای همین در چرخش، گره‌ها فقط بالا و پایین می‌روند */
export function layoutTree(tree: Tree): Layout {
  const points: Layout['points'] = {}
  const edges: Layout['edges'] = []
  let rank = 0
  let maxDepth = 0
  const walk = (n: NonNullable<Tree>, depth: number) => {
    maxDepth = Math.max(maxDepth, depth)
    if (n.left) walk(n.left, depth + 1)
    points[n.id] = { x: PAD + rank++ * GAP_X, y: PAD + depth * GAP_Y }
    if (n.right) walk(n.right, depth + 1)
    for (const c of [n.left, n.right]) if (c) edges.push({ from: n.id, to: c.id })
  }
  if (tree) walk(tree, 0)
  return { points, edges, width: PAD * 2 + Math.max(0, rank - 1) * GAP_X, height: PAD * 2 + maxDepth * GAP_Y }
}
