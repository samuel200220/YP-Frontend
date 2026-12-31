'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { artistKnowledgeApi, artistRoadmapApi, type QuestionAnswer } from './api/artistApi'
import { fetchAllPages, knowledgeApi } from './api/knowledgeApi'
import type { KnowledgeRoadmapRequest, KnowledgeSheetRequest } from './api/types'

const KEY = ['atelier', 'artist', 'sheets'] as const

/** Message lisible d'une erreur de l'API (`{ message }`), a defaut le message de l'erreur. */
export function apiErrorMessage(error: unknown): string {
  const body = (error as { body?: { message?: string } } | null)?.body
  if (body?.message) return body.message
  return error instanceof Error ? error.message : 'Une erreur est survenue.'
}

export function useMySheets() {
  // Recharge a chaque ouverture de l'onglet : le statut peut avoir ete change par la moderation.
  const query = useQuery({ queryKey: KEY, queryFn: () => artistKnowledgeApi.listMine(), refetchOnMount: 'always' })
  return { sheets: query.data ?? [], isLoading: query.isLoading, isError: query.isError, refetch: query.refetch }
}

/**
 * Enregistre une fiche (creation ou modification) puis, si demande, la soumet a moderation.
 * Si la soumission echoue (compte non valide, tag manquant...), le brouillon reste enregistre.
 */
export function useSaveSheet() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, body, submit }: { id?: string; body: KnowledgeSheetRequest; submit: boolean }) => {
      const saved = id ? await artistKnowledgeApi.update(id, body) : await artistKnowledgeApi.create(body)
      return submit ? artistKnowledgeApi.submit(saved.id) : saved
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: KEY }),
    meta: { suppressError: true },
  })
}

/** Transitions du cycle de vie et suppression d'une de mes fiches. */
export function useSheetAction(action: 'withdraw' | 'archive' | 'restore' | 'remove') {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      await artistKnowledgeApi[action](id)
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: KEY }),
    meta: { suppressError: true },
  })
}

const QUESTIONS_KEY = ['atelier', 'artist', 'questions'] as const

export function usePendingQuestions() {
  const query = useQuery({
    queryKey: QUESTIONS_KEY,
    queryFn: () => artistKnowledgeApi.listPendingQuestions(),
    refetchOnMount: 'always',
  })
  return { questions: query.data ?? [], isLoading: query.isLoading, isError: query.isError }
}

export function useAnswerQuestion() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, answer }: { id: string; answer: QuestionAnswer }) =>
      artistKnowledgeApi.answerQuestion(id, answer),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['atelier'] }),
    meta: { suppressError: true },
  })
}

const ROADMAPS_KEY = ['atelier', 'artist', 'roadmaps'] as const

export function useMyRoadmaps() {
  const query = useQuery({ queryKey: ROADMAPS_KEY, queryFn: () => artistRoadmapApi.listMine(), refetchOnMount: 'always' })
  return { roadmaps: query.data ?? [], isLoading: query.isLoading, isError: query.isError, refetch: query.refetch }
}

export function usePublishedSheetsCatalog() {
  const query = useQuery({
    queryKey: ['atelier', 'published-sheets-catalog'],
    queryFn: () => fetchAllPages((page) => knowledgeApi.listSheets({ page, sort: 'title' })),
  })
  return { sheets: query.data ?? [], isLoading: query.isLoading }
}

export function useSaveRoadmap() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, body, submit }: { id?: string; body: KnowledgeRoadmapRequest; submit: boolean }) => {
      const saved = id ? await artistRoadmapApi.update(id, body) : await artistRoadmapApi.create(body)
      return submit ? artistRoadmapApi.submit(saved.id) : saved
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['atelier'] }),
    meta: { suppressError: true },
  })
}

export function useRoadmapAction(action: 'withdraw' | 'archive' | 'restore' | 'remove') {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      await artistRoadmapApi[action](id)
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['atelier'] }),
    meta: { suppressError: true },
  })
}
