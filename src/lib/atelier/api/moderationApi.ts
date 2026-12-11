import { OpenAPI } from '@/lib/core/OpenAPI'
import { request } from '@/lib/core/request'
import type { KnowledgeRoadmap, KnowledgeSheet, ModerationQueue } from './types'

/**
 * Moderation des fiches et roadmaps de l'atelier (role ADMIN).
 * Le jeton JWT est ajoute automatiquement par `OpenAPI.TOKEN` (voir `lib/apiInit.ts`).
 */
const BASE = '/api/admin/knowledge/moderation'

export type ModerationTarget = 'sheets' | 'roadmaps'

export const moderationApi = {
  queue(): Promise<ModerationQueue> {
    return request(OpenAPI, { method: 'GET', url: `${BASE}/queue` }) as Promise<ModerationQueue>
  },

  /** Detail complet d'une fiche (sections, tags...), quel que soit son statut. */
  getSheet(id: string): Promise<KnowledgeSheet> {
    return request(OpenAPI, { method: 'GET', url: `${BASE}/sheets/{id}`, path: { id } }) as Promise<KnowledgeSheet>
  },

  /** Detail complet d'une roadmap (etapes et fiches), quel que soit son statut. */
  getRoadmap(id: string): Promise<KnowledgeRoadmap> {
    return request(OpenAPI, { method: 'GET', url: `${BASE}/roadmaps/{id}`, path: { id } }) as Promise<KnowledgeRoadmap>
  },

  /** REVIEW -> PUBLISHED ; l'auteur est notifie. */
  approve(target: ModerationTarget, id: string): Promise<unknown> {
    return request(OpenAPI, { method: 'POST', url: `${BASE}/${target}/{id}/approve`, path: { id } })
  },

  /** REVIEW -> REJECTED avec un motif facultatif, visible par l'auteur. */
  reject(target: ModerationTarget, id: string, reason?: string): Promise<unknown> {
    return request(OpenAPI, {
      method: 'POST',
      url: `${BASE}/${target}/{id}/reject`,
      path: { id },
      body: { reason: reason?.trim() || undefined },
      mediaType: 'application/json',
    })
  },
}
