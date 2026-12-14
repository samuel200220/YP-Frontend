import { OpenAPI } from '@/lib/core/OpenAPI'
import { request } from '@/lib/core/request'

export type Exercise = {
  kind: 'DRAWING' | 'LINE' | 'MIX'
  title: string
  instructions: string
  criteria: string[]
  colors: string[]
}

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

const URL = '/api/public/knowledge/sheets/{slug}/exercise'

export const exerciseApi = {
  get(slug: string): Promise<Exercise> {
    return request(OpenAPI, { method: 'GET', url: URL, path: { slug } }) as Promise<Exercise>
  },

  review(slug: string, body: ExerciseSubmission): Promise<ExerciseReview> {
    return request(OpenAPI, {
      method: 'POST', url: `${URL}/review`, path: { slug }, body, mediaType: 'application/json',
    }) as Promise<ExerciseReview>
  },
}
