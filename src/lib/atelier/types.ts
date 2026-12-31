/**
 * Modeles d'affichage de l'atelier. Ils sont construits a partir des reponses de l'API
 * (voir `mappers.ts`) et gardent la forme attendue par les composants d'interface.
 */

export type FicheSection = {
  label: string
  title: string
  paragraphs: string[]
}

/** Roadmap qui cite une fiche, avec l'etape concernee. */
export type FicheRoadmapRef = {
  slug: string
  title: string
  stepIndex: number
  stepTitle: string
}

export type Fiche = {
  slug: string
  title: string
  question: string
  category: string
  categorySlug?: string
  tool: string
  duration: string
  level: string
  summary: string
  tags: string[]
  sections: FicheSection[]
  pigmentCode?: string
  swatch?: string[]
  /** Fiches liees proposees par le backend (detail uniquement). */
  related?: Fiche[]
  /** Roadmaps publiees qui citent la fiche (detail uniquement). */
  roadmaps?: FicheRoadmapRef[]
}

export type RoadmapStep = {
  title: string
  description: string
  ficheSlugs: string[]
  fiches: Fiche[]
}

export type Roadmap = {
  slug: string
  title: string
  audience: string
  duration: string
  level: string
  summary: string
  stepCount: number
  sheetCount: number
  /** Renseignees uniquement dans la vue detail. */
  steps: RoadmapStep[]
}

export type AtelierCategory = {
  id: string
  parentId: string | null
  slug: string
  /** Discipline racine (Peinture, Dessin...) par opposition aux sous-categories (Technique, Pigment...). */
  isRoot: boolean
  name: string
  description: string
  sheetCount: number
}

export type AtelierTechnique = {
  slug: string
  name: string
  description: string
  level: string
  /** Fiche de reference ; absente quand la fiche est « a venir ». */
  ficheSlug: string | null
}

export type VisitorQuestion = {
  id: string
  text: string
  authorName: string
  status: 'pending' | 'answered'
  answerText?: string
  ficheSlug?: string
  roadmapSlug?: string
  createdAt: string
}
