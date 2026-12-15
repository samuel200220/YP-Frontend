import { OpenAPI } from '@/lib/core/OpenAPI'
import { request } from '@/lib/core/request'
import type { ProductResponse } from '@/lib/models/ProductResponse'

export type LikedArtwork = {
  id: string
  artistId: string
  artistSlug: string
  artistName: string
  title: string
  imageUrl?: string | null
  likeCount: number
}

export type Favorites = { artworks: LikedArtwork[]; products: ProductResponse[] }

export const favoritesApi = {
  list(): Promise<Favorites> {
    return request(OpenAPI, { method: 'GET', url: '/api/me/likes' }) as Promise<Favorites>
  },

  toggleProduct(id: string): Promise<{ liked: boolean }> {
    return request(OpenAPI, { method: 'POST', url: '/api/me/likes/products/{id}', path: { id } }) as Promise<{ liked: boolean }>
  },

  toggleArtwork(artistId: string, id: string): Promise<void> {
    return request(OpenAPI, {
      method: 'POST', url: '/api/v1/public/{artistId}/artworks/{id}/like', path: { artistId, id },
    }) as Promise<void>
  },
}
