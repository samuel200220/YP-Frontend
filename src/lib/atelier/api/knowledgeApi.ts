import { OpenAPI } from '@/lib/core/OpenAPI'
import { request } from '@/lib/core/request'
import type {
  KnowledgeCategory,
  KnowledgePage,
  KnowledgeQuestion,
  KnowledgeRoadmap,
  KnowledgeSheet,
  KnowledgeSheetFilters,
  KnowledgeTechnique,
  OnlineReference,
} from './types'

/** Taille maximale de page acceptee par le backend. */
export const KNOWLEDGE_MAX_PAGE_SIZE = 100

const PUBLIC = '/api/public/knowledge'

export const knowledgeApi = {
  listSheets(filters: KnowledgeSheetFilters = {}): Promise<KnowledgePage<KnowledgeSheet>> {
    return request(OpenAPI, {
      method: 'GET',
      url: `${PUBLIC}/sheets`,
      query: { size: KNOWLEDGE_MAX_PAGE_SIZE, ...filters },
    }) as Promise<KnowledgePage<KnowledgeSheet>>
  },

  /** Detail d'une fiche publiee. `countView=false` evite d'incrementer le compteur de vues. */
  getSheet(slug: string, countView = true): Promise<KnowledgeSheet> {
    return request(OpenAPI, {
      method: 'GET',
      url: `${PUBLIC}/sheets/{slug}`,
      path: { slug },
      query: { countView },
    }) as Promise<KnowledgeSheet>
  },

  listRoadmaps(page = 0, size = KNOWLEDGE_MAX_PAGE_SIZE, q?: string): Promise<KnowledgePage<KnowledgeRoadmap>> {
    return request(OpenAPI, {
      method: 'GET',
      url: `${PUBLIC}/roadmaps`,
      query: { page, size, q },
    }) as Promise<KnowledgePage<KnowledgeRoadmap>>
  },

  getRoadmap(slug: string, countView = true): Promise<KnowledgeRoadmap> {
    return request(OpenAPI, {
      method: 'GET',
      url: `${PUBLIC}/roadmaps/{slug}`,
      path: { slug },
      query: { countView },
    }) as Promise<KnowledgeRoadmap>
  },

  listCategories(): Promise<KnowledgeCategory[]> {
    return request(OpenAPI, { method: 'GET', url: `${PUBLIC}/categories` }) as Promise<KnowledgeCategory[]>
  },

  listTechniques(): Promise<KnowledgeTechnique[]> {
    return request(OpenAPI, { method: 'GET', url: `${PUBLIC}/techniques` }) as Promise<KnowledgeTechnique[]>
  },

  listQuestions(limit = 20): Promise<KnowledgeQuestion[]> {
    return request(OpenAPI, {
      method: 'GET',
      url: `${PUBLIC}/questions`,
      query: { limit },
    }) as Promise<KnowledgeQuestion[]>
  },

  /** Recherche en ligne, reservee aux utilisateurs connectes. */
  searchOnline(q: string, lang?: string): Promise<OnlineReference[]> {
    return request(OpenAPI, {
      method: 'GET',
      url: '/api/knowledge/online-search',
      query: { q, lang },
    }) as Promise<OnlineReference[]>
  },

  askQuestion(text: string, authorName?: string): Promise<KnowledgeQuestion> {
    return request(OpenAPI, {
      method: 'POST',
      url: `${PUBLIC}/questions`,
      body: { text, authorName: authorName?.trim() || undefined },
      mediaType: 'application/json',
    }) as Promise<KnowledgeQuestion>
  },
}

/** Charge toutes les pages d'une liste paginee (le backend plafonne a 100 elements par page). */
export async function fetchAllPages<T>(
  fetchPage: (page: number) => Promise<KnowledgePage<T>>,
): Promise<T[]> {
  const first = await fetchPage(0)
  const items = [...first.content]
  for (let page = 1; page < first.totalPages; page += 1) {
    items.push(...(await fetchPage(page)).content)
  }
  return items
}
