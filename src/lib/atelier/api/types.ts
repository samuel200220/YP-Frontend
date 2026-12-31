/**
 * Contrats de l'API « atelier » (module backend `knowledge`).
 * Ecrits a la main d'apres les DTO du backend : ce dossier n'est pas ecrase par
 * `npm run generate:api` (qui regenere `lib/core`, `lib/models` et `lib/services`).
 */

export type KnowledgeLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'ALL_LEVELS'
export type KnowledgeContentStatus = 'DRAFT' | 'REVIEW' | 'PUBLISHED' | 'REJECTED' | 'ARCHIVED'
export type KnowledgeQuestionStatus = 'PENDING' | 'ANSWERED'

export type KnowledgePage<T> = {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export type KnowledgeCategorySummary = { id: string; name: string; slug: string }

export type KnowledgeTag = { id: string; name: string; slug: string }

export type KnowledgeAuthor = { id: string; name: string; slug?: string | null; avatarUrl?: string | null }

export type KnowledgeSection = { label?: string | null; title: string; paragraphs: string[] }

export type KnowledgeRoadmapRef = {
  id: string
  slug: string
  title: string
  stepPosition: number
  stepTitle?: string | null
}

export type KnowledgeSheet = {
  id: string
  slug: string
  title: string
  question: string
  summary?: string | null
  tool?: string | null
  readingTimeMinutes?: number | null
  level: KnowledgeLevel
  category?: KnowledgeCategorySummary | null
  tags?: KnowledgeTag[] | null
  author?: KnowledgeAuthor | null
  status: KnowledgeContentStatus
  viewCount: number
  coverImageUrl?: string | null
  pigmentCode?: string | null
  swatch?: string[] | null
  publishedAt?: string | null
  updatedAt?: string | null
  // --- detail uniquement
  sections?: KnowledgeSection[] | null
  /** Devoir de la fiche (detail). */
  exercise?: ExerciseDefinition | null
  relatedSheets?: KnowledgeSheet[] | null
  roadmaps?: KnowledgeRoadmapRef[] | null
  /** Motif du rejet par la moderation (espace artiste uniquement). */
  rejectionReason?: string | null
  /** Date d'envoi en revision (espace artiste et moderation). */
  submittedAt?: string | null
  reviewedAt?: string | null
}

export type KnowledgeRoadmapStep = {
  position: number
  title: string
  description?: string | null
  sheets?: KnowledgeSheet[] | null
}

export type KnowledgeRoadmap = {
  id: string
  slug: string
  title: string
  summary?: string | null
  audience?: string | null
  durationLabel?: string | null
  level: KnowledgeLevel
  category?: KnowledgeCategorySummary | null
  author?: KnowledgeAuthor | null
  status: KnowledgeContentStatus
  viewCount: number
  stepCount: number
  sheetCount: number
  publishedAt?: string | null
  updatedAt?: string | null
  // --- detail uniquement
  exercise?: ExerciseDefinition | null
  steps?: KnowledgeRoadmapStep[] | null
  rejectionReason?: string | null
  submittedAt?: string | null
  reviewedAt?: string | null
}

/** Contenus en attente de moderation (statut REVIEW), les plus anciens d'abord. */
export type ModerationQueue = {
  sheets: KnowledgeSheet[]
  roadmaps: KnowledgeRoadmap[]
}

export type KnowledgeCategory = {
  id: string
  parentId?: string | null
  name: string
  slug: string
  description?: string | null
  icon?: string | null
  color?: string | null
  displayOrder: number
  publishedSheetCount: number
}

export type KnowledgeTechnique = {
  id: string
  name: string
  slug: string
  description?: string | null
  icon?: string | null
  level: KnowledgeLevel
  displayOrder: number
  sheetId?: string | null
  sheetSlug?: string | null
  sheetTitle?: string | null
}

export type KnowledgeQuestion = {
  id: string
  text: string
  authorName?: string | null
  status: KnowledgeQuestionStatus
  answerText?: string | null
  sheetId?: string | null
  sheetSlug?: string | null
  roadmapId?: string | null
  roadmapSlug?: string | null
  createdAt: string
  answeredAt?: string | null
}

export type KnowledgeSheetFilters = {
  q?: string
  category?: string
  level?: KnowledgeLevel
  tag?: string
  sort?: 'recent' | 'popular' | 'title'
  page?: number
  size?: number
}

/** Corps de creation / modification d'une fiche (espace artiste). */
export type KnowledgeSheetRequest = {
  title: string
  question: string
  summary?: string
  tool?: string
  readingTimeMinutes?: number
  level: KnowledgeLevel
  categoryId: string
  tags?: string[]
  sections?: { label?: string; title: string; paragraphs: string[] }[]
  /** Obligatoire pour publier. */
  exercise?: ExerciseInput
}

export type KnowledgeRoadmapStepInput = {
  title: string
  description?: string
  sheetIds: string[]
}

/** Corps de creation / modification d'une roadmap (espace artiste). */
export type KnowledgeRoadmapRequest = {
  title: string
  summary?: string
  audience?: string
  durationLabel?: string
  level: KnowledgeLevel
  categoryId?: string
  exercise?: ExerciseInput
  steps: KnowledgeRoadmapStepInput[]
}

export interface OnlineReference {
  title: string
  excerpt: string
  url: string
  source: string
}

export type ExerciseKind = 'DRAWING' | 'LINE' | 'MIX'

/** Devoir tel que le serveur le renvoie. */
export type ExerciseDefinition = {
  kind: ExerciseKind
  title: string
  /** Une etape par ligne. */
  instructions: string
  criteria: string[]
  colors: string[]
  minItems: number
}

/** Devoir tel que le peintre le saisit. */
export type ExerciseInput = Pick<ExerciseDefinition, 'kind' | 'title' | 'instructions' | 'colors' | 'minItems'>
