'use client'

import Link from 'next/link'
import { useFavorites } from '@/hooks/useFavorites'
import { SafeImage } from '@/components/ui/SafeImage'
import { formatPrice } from '@/lib/utils'
import LikeButton from './LikeButton'
import AddToCartButton from './AddToCartButton'

/** Oeuvres et articles aimes par le collectionneur. */
export default function FavoritesTab() {
  const { favorites, isLoading } = useFavorites()
  const { artworks, products } = favorites

  if (isLoading) return <p className="text-sm text-foreground/50">Chargement…</p>
  if (artworks.length + products.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-foreground/15 py-14 text-center text-sm text-foreground/50">
        Vous n’avez encore rien aimé. <Link href="/shop" className="text-accent underline">Parcourir la boutique</Link>
      </div>
    )
  }

  // L'image d'un article est celle de son oeuvre aimee, quand on l'a.
  const imageOf = (artworkId?: string) => artworks.find((a) => a.id === artworkId)?.imageUrl

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {products.map((product) => (
        <article key={product.id} className="flex flex-col gap-3 rounded-2xl border border-foreground/10 bg-background p-4">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-serif text-lg font-semibold">{product.name}</h3>
            <LikeButton productId={product.id!} />
          </div>
          <p className="text-sm text-foreground/50">{product.description}</p>
          <p className="mt-auto text-lg font-black text-accent">{formatPrice(product.price || 0)}</p>
          <AddToCartButton product={product} imageUrl={imageOf(product.artworkId)} />
        </article>
      ))}
      {artworks.map((artwork) => (
        <article key={artwork.id} className="flex flex-col gap-3 rounded-2xl border border-foreground/10 bg-background p-4">
          <Link href={`/${artwork.artistSlug}/gallery/${artwork.id}`} className="relative block aspect-[4/3] overflow-hidden rounded-xl bg-foreground/5">
            <SafeImage src={artwork.imageUrl || '/images/placeholder.png'} alt={artwork.title} fill sizes="33vw" className="object-cover" />
          </Link>
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-serif text-lg font-semibold">{artwork.title}</h3>
              <p className="text-xs text-foreground/50">{artwork.artistName}</p>
            </div>
            <LikeButton artistId={artwork.artistId} artworkId={artwork.id} count={artwork.likeCount} />
          </div>
        </article>
      ))}
    </div>
  )
}
