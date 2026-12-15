import type { Project } from './types'

/** Projects shown in the overview: 2 × 2 on desktop, so more would only push the rest down. */
export const MAX_PINNED = 4

/** In progress or in review, the closest deadline first. */
export const activeProjects = (projects: readonly Project[]): Project[] =>
  projects.filter((p) => p.status === 'in_progress' || p.status === 'review').sort((a, b) => (a.deadline ?? '9999').localeCompare(b.deadline ?? '9999'))

/** Active projects pinned to the overview, in the order they were pinned. A finished one frees its place. */
export const pinnedProjects = (projects: readonly Project[]): Project[] =>
  activeProjects(projects)
    .filter((p) => p.pinned_at)
    .sort((a, b) => Date.parse(a.pinned_at!) - Date.parse(b.pinned_at!))
    .slice(0, MAX_PINNED)

/** The pinned ones, or the ones with the closest deadline while nothing is pinned. */
export function overviewProjects(projects: readonly Project[]): Project[] {
  const pinned = pinnedProjects(projects)
  return pinned.length ? pinned : activeProjects(projects).slice(0, MAX_PINNED)
}
