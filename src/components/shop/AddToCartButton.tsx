'use client'

import { useEffect, useState } from 'react'
import { ShoppingCart } from 'lucide-react'
import { useCartStore } from '@/store/cartStore'
import { toast } from '@/lib/toast'
import { cn, formatPrice } from '@/lib/utils'
import type { ProductResponse } from '@/lib/models/ProductResponse'

type Props = { product: ProductResponse; imageUrl?: string | null; artistName?: string; className?: string }

/** Ajoute un article au panier, dans la limite du stock. */
export default function AddToCartButton({ product, imageUrl, artistName, className }: Props) {
  const { items, addItem } = useCartStore()
  // Le panier est lu dans le navigateur : on attend le montage pour l'afficher.
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  const stock = product.stockQuantity ?? 0
  const inCart = mounted ? items.find((item) => item.id === product.id)?.quantity ?? 0 : 0
  const soldOut = stock < 1
  const maxReached = !soldOut && inCart >= stock

  return (
    <button
      type="button"
      disabled={soldOut || maxReached}
      onClick={(event) => {
        event.preventDefault()
        event.stopPropagation()
        addItem({
          id: product.id!,
          title: product.name!,
          price: product.price || 0,
          imageUrl: imageUrl || '/images/placeholder.png',
          artistId: product.artistId!,
          artistName: artistName || 'Artiste Yow',
          stock,
        })
        toast.success(`${product.name} ajouté au panier (${formatPrice(useCartStore.getState().getTotal())})`)
      }}
      className={cn('flex w-full items-center justify-center gap-2 rounded-xl bg-foreground py-3 text-[11px] font-black uppercase tracking-widest text-background transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40', className)}
    >
      <ShoppingCart size={16} />
      {soldOut ? 'Rupture de stock' : maxReached ? `Stock maximum au panier (${inCart})` : inCart > 0 ? `Ajouter encore (${inCart} au panier)` : 'Ajouter au panier'}
    </button>
  )
}
