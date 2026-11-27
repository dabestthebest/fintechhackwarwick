export type Review = 'contacted' | 'escalated' | 'confirmed' | 'rejected'

export function advanceReview(current: readonly Review[], next: Review): readonly Review[] {
  const previous = current.at(-1)
  if (!previous && next === 'contacted') return [...current, next]
  if (previous === 'contacted' && next !== 'contacted') return [...current, next]
  if (previous === 'escalated' && (next === 'confirmed' || next === 'rejected')) return [...current, next]
  return current
}
