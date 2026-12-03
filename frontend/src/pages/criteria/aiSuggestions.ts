import type { Criterion, Id, Unit } from '../../data/types'
import { normalizeText } from '../../utils/format'

export interface LinkProposal {
  criterionId: Id
  unitId: Id
  /** Shared words that justify the proposal (may be empty for fallbacks). */
  sharedWords: string[]
}

const stem = (word: string) => word.slice(0, 6)

function words(text: string): string[] {
  return normalizeText(text)
    .split(/[^a-z0-9ñ]+/)
    .filter((w) => w.length >= 5)
}

/**
 * Offline simulation of the Claude API suggestion (UC-025 / FRQ-021): for every unlinked
 * criterion, pick the unit whose name shares the most word stems with the criterion
 * description and the teacher's request. Falls back to the first draft unit, else the last unit.
 * The result is only a proposal: it is never applied without the teacher's acceptance.
 */
export function suggestLinks(unlinked: Criterion[], units: Unit[], request: string): LinkProposal[] {
  if (units.length === 0) return []
  const requestStems = new Set(words(request).map(stem))
  const fallback = units.find((u) => u.isDraft) ?? units[units.length - 1]

  return unlinked.map((criterion) => {
    const criterionStems = new Set([...words(criterion.description).map(stem), ...requestStems])
    let best: { unit: Unit; shared: string[] } | null = null
    for (const unit of units) {
      const shared = words(unit.name).filter((w) => criterionStems.has(stem(w)))
      if (shared.length > 0 && (!best || shared.length > best.shared.length)) best = { unit, shared }
    }
    return best
      ? { criterionId: criterion.id, unitId: best.unit.id, sharedWords: [...new Set(best.shared)] }
      : { criterionId: criterion.id, unitId: fallback.id, sharedWords: [] }
  })
}
