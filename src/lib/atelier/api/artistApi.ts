import { OpenAPI } from '@/lib/core/OpenAPI'
import { request } from '@/lib/core/request'
import type {
  KnowledgeQuestion,
  KnowledgeRoadmap,
  KnowledgeRoadmapRequest,
  KnowledgeSheet,
  KnowledgeSheetRequest,
} from './types'

/**
 * Espace artiste de l'atelier (role ARTIST). Le jeton JWT est ajoute automatiquement
 * par `OpenAPI.TOKEN` (voir `lib/apiInit.ts`).
 */
const BASE = '/api/knowledge/sheets'

export type QuestionAnswer = { answerText: string } | { sheetId: string }

export const artistKnowledgeApi = {
  listMine(): Promise<KnowledgeSheet[]> {
    return request(OpenAPI, { method: 'GET', url: `${BASE}/me` }) as Promise<KnowledgeSheet[]>
  },

  /** Detail d'une de mes fiches, quel que soit son statut (sections, motif de rejet...). */
  getMine(id: string): Promise<KnowledgeSheet> {
    return request(OpenAPI, { method: 'GET', url: `${BASE}/me/{id}`, path: { id } }) as Promise<KnowledgeSheet>
  },

  create(body: KnowledgeSheetRequest): Promise<KnowledgeSheet> {
    return request(OpenAPI, { method: 'POST', url: BASE, body, mediaType: 'application/json' }) as Promise<KnowledgeSheet>
  },

  /** Toute modification renvoie la fiche en brouillon (resoumission a moderation requise). */
  update(id: string, body: KnowledgeSheetRequest): Promise<KnowledgeSheet> {
    return request(OpenAPI, {
      method: 'PUT', url: `${BASE}/{id}`, path: { id }, body, mediaType: 'application/json',
    }) as Promise<KnowledgeSheet>
  },

  submit(id: string): Promise<KnowledgeSheet> {
    return request(OpenAPI, { method: 'POST', url: `${BASE}/{id}/submit`, path: { id } }) as Promise<KnowledgeSheet>
  },

  withdraw(id: string): Promise<KnowledgeSheet> {
    return request(OpenAPI, { method: 'POST', url: `${BASE}/{id}/withdraw`, path: { id } }) as Promise<KnowledgeSheet>
  },

  archive(id: string): Promise<KnowledgeSheet> {
    return request(OpenAPI, { method: 'POST', url: `${BASE}/{id}/archive`, path: { id } }) as Promise<KnowledgeSheet>
  },

  restore(id: string): Promise<KnowledgeSheet> {
    return request(OpenAPI, { method: 'POST', url: `${BASE}/{id}/restore`, path: { id } }) as Promise<KnowledgeSheet>
  },

  remove(id: string): Promise<void> {
    return request(OpenAPI, { method: 'DELETE', url: `${BASE}/{id}`, path: { id } }) as Promise<void>
  },

  /** Questions de visiteurs encore sans reponse. */
  listPendingQuestions(): Promise<KnowledgeQuestion[]> {
    return request(OpenAPI, {
      method: 'GET', url: '/api/knowledge/questions', query: { status: 'PENDING' },
    }) as Promise<KnowledgeQuestion[]>
  },

  /** Repond a une question, par un texte ou avec une de mes fiches. */
  answerQuestion(id: string, answer: QuestionAnswer): Promise<KnowledgeQuestion> {
    return request(OpenAPI, {
      method: 'POST', url: '/api/knowledge/questions/{id}/link', path: { id },
      body: answer, mediaType: 'application/json',
    }) as Promise<KnowledgeQuestion>
  },
}

const ROADMAPS_BASE = '/api/knowledge/roadmaps'

export const artistRoadmapApi = {
  listMine(): Promise<KnowledgeRoadmap[]> {
    return request(OpenAPI, { method: 'GET', url: `${ROADMAPS_BASE}/me` }) as Promise<KnowledgeRoadmap[]>
  },

  getMine(id: string): Promise<KnowledgeRoadmap> {
    return request(OpenAPI, { method: 'GET', url: `${ROADMAPS_BASE}/me/{id}`, path: { id } }) as Promise<KnowledgeRoadmap>
  },

  create(body: KnowledgeRoadmapRequest): Promise<KnowledgeRoadmap> {
    return request(OpenAPI, { method: 'POST', url: ROADMAPS_BASE, body, mediaType: 'application/json' }) as Promise<KnowledgeRoadmap>
  },

  update(id: string, body: KnowledgeRoadmapRequest): Promise<KnowledgeRoadmap> {
    return request(OpenAPI, {
      method: 'PUT', url: `${ROADMAPS_BASE}/{id}`, path: { id }, body, mediaType: 'application/json',
    }) as Promise<KnowledgeRoadmap>
  },

  submit(id: string): Promise<KnowledgeRoadmap> {
    return request(OpenAPI, { method: 'POST', url: `${ROADMAPS_BASE}/{id}/submit`, path: { id } }) as Promise<KnowledgeRoadmap>
  },

  withdraw(id: string): Promise<KnowledgeRoadmap> {
    return request(OpenAPI, { method: 'POST', url: `${ROADMAPS_BASE}/{id}/withdraw`, path: { id } }) as Promise<KnowledgeRoadmap>
  },

  archive(id: string): Promise<KnowledgeRoadmap> {
    return request(OpenAPI, { method: 'POST', url: `${ROADMAPS_BASE}/{id}/archive`, path: { id } }) as Promise<KnowledgeRoadmap>
  },

  restore(id: string): Promise<KnowledgeRoadmap> {
    return request(OpenAPI, { method: 'POST', url: `${ROADMAPS_BASE}/{id}/restore`, path: { id } }) as Promise<KnowledgeRoadmap>
  },

  remove(id: string): Promise<void> {
    return request(OpenAPI, { method: 'DELETE', url: `${ROADMAPS_BASE}/{id}`, path: { id } }) as Promise<void>
  },
}
