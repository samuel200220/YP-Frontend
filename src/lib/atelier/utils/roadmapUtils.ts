import type { Roadmap } from '@/lib/atelier/types'

/** Nombre de fiches distinctes citees par une roadmap (vue detail). */
export function countRoadmapFiches(roadmap: Roadmap) {
  return new Set(roadmap.steps.flatMap((step) => step.ficheSlugs)).size
}
