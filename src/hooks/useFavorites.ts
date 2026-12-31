'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { favoritesApi } from '@/lib/services/favoritesApi'
import { useAuthStore } from '@/store/authStore'
import { toast } from '@/lib/toast'

/** « J'aime » enregistres sur le serveur : la source de verite de tous les coeurs de l'application. */
export function useFavorites() {
  const queryClient = useQueryClient()
  const { user, isAuthenticated } = useAuthStore()
  const canLike = isAuthenticated && (user?.role === 'ROLE_BUYER' || user?.role === 'ROLE_ARTIST')
  const key = ['favorites', user?.email]

  const query = useQuery({ queryKey: key, queryFn: () => favoritesApi.list(), enabled: canLike })

  const toggle = useMutation({
    mutationFn: async (target: { productId: string } | { artistId: string; artworkId: string }) => {
      if ('productId' in target) await favoritesApi.toggleProduct(target.productId)
      else await favoritesApi.toggleArtwork(target.artistId, target.artworkId)
    },
    onSuccess: () => Promise.all([
      queryClient.invalidateQueries({ queryKey: key }),
      queryClient.invalidateQueries({ queryKey: ['artworks'] }),
    ]),
    onError: (error) => toast.error(error, 'J’aime non enregistré'),
  })

  return {
    canLike,
    isAuthenticated,
    favorites: query.data ?? { artworks: [], products: [] },
    isLoading: query.isLoading && canLike,
    isPending: toggle.isPending,
    isProductLiked: (id?: string) => !!query.data?.products.some((p) => p.id === id),
    isArtworkLiked: (id?: string) => !!query.data?.artworks.some((a) => a.id === id),
    toggle: toggle.mutate,
  }
}
