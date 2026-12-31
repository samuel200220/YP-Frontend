'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { moderationApi, type ModerationTarget } from './api/moderationApi'
import type { KnowledgeRoadmap, KnowledgeSheet } from './api/types'

const QUEUE_KEY = ['atelier', 'moderation', 'queue'] as const

/** File d'attente de moderation : fiches et roadmaps en revision. */
export function useModerationQueue() {
  const query = useQuery({ queryKey: QUEUE_KEY, queryFn: () => moderationApi.queue() })
  return {
    sheets: query.data?.sheets ?? [],
    roadmaps: query.data?.roadmaps ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    isFetching: query.isFetching,
    refetch: query.refetch,
  }
}

/** Detail d'un contenu a moderer, charge a la demande. */
export function useModerationDetail(target: ModerationTarget, id: string | null) {
  return useQuery<KnowledgeSheet | KnowledgeRoadmap>({
    queryKey: ['atelier', 'moderation', target, id],
    queryFn: () => (target === 'sheets' ? moderationApi.getSheet(id!) : moderationApi.getRoadmap(id!)),
    enabled: !!id,
  })
}

/** Approbation ou rejet ; rafraichit la file et les listes publiques de l'atelier. */
export function useModerationDecision() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ target, id, decision, reason }: {
      target: ModerationTarget
      id: string
      decision: 'approve' | 'reject'
      reason?: string
    }) => (decision === 'approve' ? moderationApi.approve(target, id) : moderationApi.reject(target, id, reason)),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['atelier'] }),
    meta: { suppressError: true },
  })
}
