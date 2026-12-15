import { OpenAPI } from '@/lib/core/OpenAPI'
import { request } from '@/lib/core/request'
import type { ExerciseDefinition } from './types'

export type Exercise = ExerciseDefinition

export type ExerciseReview = {
  score: number
  appreciation: string
  comprehension: string
  strengths: string[]
  improvements: string[]
  byAi: boolean
}

export type ExerciseSubmission = {
  canvas: string
  pigments: { name: string; parts: number }[]
  mixedColor?: string
}

/** Le devoir d'une fiche, ou l'exercice final d'une roadmap. */
export type ExerciseTarget = 'sheets' | 'roadmaps'

const url = (target: ExerciseTarget) => `/api/public/knowledge/${target}/{slug}/exercise`

export const exerciseApi = {
  get(target: ExerciseTarget, slug: string): Promise<Exercise> {
    return request(OpenAPI, { method: 'GET', url: url(target), path: { slug } }) as Promise<Exercise>
  },

  review(target: ExerciseTarget, slug: string, body: ExerciseSubmission): Promise<ExerciseReview> {
    return request(OpenAPI, {
      method: 'POST', url: `${url(target)}/review`, path: { slug }, body, mediaType: 'application/json',
    }) as Promise<ExerciseReview>
  },
}
