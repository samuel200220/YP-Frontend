import type { Fiche } from '@/lib/atelier/types'

export type RelatedFiche = {
  fiche: Fiche
  reason: string
  sharedTags: string[]
}

/**
 * Presente les fiches liees fournies par le backend (declarees par l'auteur, puis completees
 * par des fiches populaires de la meme categorie) avec la raison de la suggestion.
 */
export function describeRelatedFiches(current: Fiche, limit = 4): RelatedFiche[] {
  return (current.related ?? []).slice(0, limit).map((fiche) => {
    const sharedTags = fiche.tags.filter((tag) => current.tags.includes(tag))
    let reason = 'À découvrir'
    if (sharedTags.length >= 2) {
      reason = `${sharedTags.length} sujets en commun`
    } else if (sharedTags.length === 1) {
      reason = sharedTags[0]
    } else if (fiche.category === current.category) {
      reason = `Même catégorie · ${fiche.category}`
    }
    return { fiche, reason, sharedTags }
  })
}
