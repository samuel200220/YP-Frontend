'use client'

import { useState } from 'react'
import { Heart } from 'lucide-react'
import { useFavorites } from '@/hooks/useFavorites'
import { toast } from '@/lib/toast'
import { cn } from '@/lib/utils'

type Props = (
  | { productId: string; artistId?: never; artworkId?: never }
  | { productId?: never; artistId: string; artworkId: string }
) & {
  /** Compteur public d'une oeuvre, affiche a cote du coeur. */
  count?: number
  className?: string
}

export default function LikeButton(props: Props) {
  const { canLike, isPending, isProductLiked, isArtworkLiked, toggle } = useFavorites()
  const liked = props.productId ? isProductLiked(props.productId) : isArtworkLiked(props.artworkId)
  // Le compteur recu date du chargement de la page : on l'ajuste apres un clic.
  const [delta, setDelta] = useState(0)

  return (
    <button
      type="button"
      aria-pressed={liked}
      aria-label={liked ? 'Ne plus aimer' : 'J’aime'}
      disabled={isPending}
      onClick={(event) => {
        event.preventDefault()
        event.stopPropagation()
        if (!canLike) {
          toast.error('Connectez-vous avec un compte collectionneur pour aimer.')
          return
        }
        setDelta((value) => value + (liked ? -1 : 1))
        toggle(props.productId ? { productId: props.productId } : { artistId: props.artistId!, artworkId: props.artworkId! })
      }}
      className={cn('flex items-center gap-1.5 transition-colors', liked ? 'text-accent' : 'text-foreground/40 hover:text-accent', props.className)}
    >
      <Heart className={cn('w-5 h-5', liked && 'fill-current')} />
      {props.count !== undefined && <span className="text-xs font-bold">{Math.max(0, props.count + delta)}</span>}
    </button>
  )
}
