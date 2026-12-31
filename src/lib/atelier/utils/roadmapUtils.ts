import type { Roadmap } from '@/lib/atelier/types'

/** Nombre de fiches distinctes citees par une roadmap (vue detail). */
export function countRoadmapFiches(roadmap: Roadmap) {
  return new Set(roadmap.steps.flatMap((step) => step.ficheSlugs)).size
}

const SOURCE_LINE = /\n+Source : (.+?) \| (https:\/\/\S+)\s*$/

/** Separe le resume de sa ligne « Source : nom | https://... » (parcours repris d'un programme existant). */
export function splitRoadmapSource(summary: string) {
  const match = summary.match(SOURCE_LINE)
  if (!match) return { text: summary, source: null }
  return { text: summary.slice(0, match.index), source: { name: match[1], url: match[2] } }
}
