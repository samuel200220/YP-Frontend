'use client'

import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchAllPages, knowledgeApi } from './api/knowledgeApi'
import { toCategory, toFiche, toQuestion, toRoadmap, toTechnique } from './mappers'

/**
 * Hooks de lecture de l'atelier. Les contenus publics sont mis en cache par react-query ;
 * le detail d'une fiche ou d'une roadmap est charge une seule fois par visite (une vue comptee).
 */

const KEY = ['atelier'] as const

export const fichesQuery = () =>
  queryOptions({
    queryKey: [...KEY, 'fiches'],
    queryFn: async () => (await fetchAllPages((page) => knowledgeApi.listSheets({ page, sort: 'recent' }))).map(toFiche),
  })

export const roadmapsQuery = () =>
  queryOptions({
    queryKey: [...KEY, 'roadmaps'],
    queryFn: async () => (await fetchAllPages((page) => knowledgeApi.listRoadmaps(page))).map(toRoadmap),
  })

export const ficheQuery = (slug: string) =>
  queryOptions({
    queryKey: [...KEY, 'fiche', slug],
    queryFn: async () => toFiche(await knowledgeApi.getSheet(slug)),
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    retry: false,
  })

export const roadmapQuery = (slug: string) =>
  queryOptions({
    queryKey: [...KEY, 'roadmap', slug],
    queryFn: async () => toRoadmap(await knowledgeApi.getRoadmap(slug)),
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    retry: false,
  })

/** Apercu d'une roadmap (page d'accueil) : ne compte pas de vue. */
export const roadmapPreviewQuery = (slug: string) =>
  queryOptions({
    queryKey: [...KEY, 'roadmap-preview', slug],
    queryFn: async () => toRoadmap(await knowledgeApi.getRoadmap(slug, false)),
    staleTime: 5 * 60 * 1000,
    retry: false,
  })

export const categoriesQuery = () =>
  queryOptions({
    queryKey: [...KEY, 'categories'],
    // Liste plate : racines (disciplines) et sous-categories ; `isRoot` permet de les distinguer.
    queryFn: async () => (await knowledgeApi.listCategories()).map(toCategory),
  })

export const techniquesQuery = () =>
  queryOptions({
    queryKey: [...KEY, 'techniques'],
    queryFn: async () => (await knowledgeApi.listTechniques()).map(toTechnique),
  })

export const questionsQuery = (limit = 20) =>
  queryOptions({
    queryKey: [...KEY, 'questions', limit],
    queryFn: async () => (await knowledgeApi.listQuestions(limit)).map(toQuestion),
  })

export function usePublishedFiches() {
  const query = useQuery(fichesQuery())
  return { fiches: query.data ?? [], isLoading: query.isLoading, isError: query.isError, refetch: query.refetch }
}

export function usePublishedRoadmaps() {
  const query = useQuery(roadmapsQuery())
  return { roadmaps: query.data ?? [], isLoading: query.isLoading, isError: query.isError, refetch: query.refetch }
}

export function useFiche(slug: string) {
  const query = useQuery(ficheQuery(slug))
  return { fiche: query.data, isLoading: query.isLoading, isError: query.isError, error: query.error, refetch: query.refetch }
}

export function useRoadmap(slug: string) {
  const query = useQuery(roadmapQuery(slug))
  return { roadmap: query.data, isLoading: query.isLoading, isError: query.isError, error: query.error, refetch: query.refetch }
}

export function useRoadmapPreview(slug: string | undefined) {
  const query = useQuery({ ...roadmapPreviewQuery(slug ?? ''), enabled: Boolean(slug) })
  return { roadmap: query.data }
}

export function useCategories() {
  const query = useQuery(categoriesQuery())
  return { categories: query.data ?? [], isLoading: query.isLoading, isError: query.isError, refetch: query.refetch }
}

export function useTechniques() {
  const query = useQuery(techniquesQuery())
  return { techniques: query.data ?? [], isLoading: query.isLoading, isError: query.isError, refetch: query.refetch }
}

export function useQuestions(limit = 20) {
  const query = useQuery(questionsQuery(limit))
  return { questions: query.data ?? [], isLoading: query.isLoading, isError: query.isError }
}

/** Pose une question en tant que visiteur anonyme. L'erreur est geree par l'appelant (pas de toast global). */
export function useAskQuestion() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ text, authorName }: { text: string; authorName?: string }) =>
      knowledgeApi.askQuestion(text.trim(), authorName),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [...KEY, 'questions'] }),
    meta: { suppressError: true },
  })
}

/** Erreur 404 de l'API : contenu inexistant ou non publie. */
export function isNotFound(error: unknown): boolean {
  return (error as { status?: number } | null)?.status === 404
}
