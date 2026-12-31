import type {
  AtelierCategory,
  AtelierTechnique,
  Fiche,
  FicheRoadmapRef,
  Roadmap,
  VisitorQuestion,
} from './types'
import type {
  KnowledgeCategory,
  KnowledgeLevel,
  KnowledgeQuestion,
  KnowledgeRoadmap,
  KnowledgeSheet,
  KnowledgeTechnique,
} from './api/types'

export const LEVEL_LABELS: Record<KnowledgeLevel, string> = {
  BEGINNER: 'Débutant',
  INTERMEDIATE: 'Intermédiaire',
  ADVANCED: 'Avancé',
  ALL_LEVELS: 'Tous niveaux',
}

export function levelLabel(level: KnowledgeLevel | null | undefined): string {
  return level ? (LEVEL_LABELS[level] ?? level) : ''
}

export function toFiche(sheet: KnowledgeSheet): Fiche {
  const roadmaps: FicheRoadmapRef[] | undefined = sheet.roadmaps?.map((ref) => ({
    slug: ref.slug,
    title: ref.title,
    stepIndex: ref.stepPosition,
    stepTitle: ref.stepTitle ?? '',
  }))

  return {
    slug: sheet.slug,
    title: sheet.title,
    question: sheet.question,
    category: sheet.category?.name ?? 'Sans catégorie',
    categorySlug: sheet.category?.slug,
    tool: sheet.tool ?? '',
    duration: sheet.readingTimeMinutes ? `${sheet.readingTimeMinutes} min` : '—',
    level: levelLabel(sheet.level),
    summary: sheet.summary ?? '',
    tags: (sheet.tags ?? []).map((tag) => tag.name),
    sections: (sheet.sections ?? []).map((section) => ({
      label: section.label ?? 'Contenu',
      title: section.title,
      paragraphs: section.paragraphs ?? [],
    })),
    pigmentCode: sheet.pigmentCode ?? undefined,
    swatch: sheet.swatch && sheet.swatch.length > 0 ? sheet.swatch : undefined,
    related: sheet.relatedSheets?.map(toFiche),
    roadmaps,
  }
}

export function toRoadmap(roadmap: KnowledgeRoadmap): Roadmap {
  return {
    slug: roadmap.slug,
    title: roadmap.title,
    audience: roadmap.audience ?? '',
    duration: roadmap.durationLabel ?? '',
    level: levelLabel(roadmap.level),
    summary: roadmap.summary ?? '',
    stepCount: roadmap.stepCount,
    sheetCount: roadmap.sheetCount,
    steps: (roadmap.steps ?? []).map((step) => {
      const fiches = (step.sheets ?? []).map(toFiche)
      return {
        title: step.title,
        description: step.description ?? '',
        ficheSlugs: fiches.map((fiche) => fiche.slug),
        fiches,
      }
    }),
  }
}

export function toCategory(category: KnowledgeCategory): AtelierCategory {
  return {
    id: category.id,
    parentId: category.parentId ?? null,
    slug: category.slug,
    isRoot: !category.parentId,
    name: category.name,
    description: category.description ?? '',
    sheetCount: category.publishedSheetCount,
  }
}

export function toTechnique(technique: KnowledgeTechnique): AtelierTechnique {
  return {
    slug: technique.slug,
    name: technique.name,
    description: technique.description ?? '',
    level: levelLabel(technique.level),
    ficheSlug: technique.sheetSlug ?? null,
  }
}

export function toQuestion(question: KnowledgeQuestion): VisitorQuestion {
  return {
    id: question.id,
    text: question.text,
    authorName: question.authorName || 'Visiteur anonyme',
    status: question.status === 'ANSWERED' ? 'answered' : 'pending',
    answerText: question.answerText ?? undefined,
    ficheSlug: question.sheetSlug ?? undefined,
    roadmapSlug: question.roadmapSlug ?? undefined,
    createdAt: question.createdAt,
  }
}
