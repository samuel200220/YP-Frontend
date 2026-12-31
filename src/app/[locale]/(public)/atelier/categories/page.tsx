'use client'

import { useMemo, useState } from 'react'
import { Link } from '@/i18n/navigation'
import { useCategories, usePublishedFiches } from '@/lib/atelier/hooks'
import { AtelierError, AtelierLoading } from '@/components/atelier/AtelierState'
import { Palette, Pencil, Gem, Printer, Paintbrush } from 'lucide-react'

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  peinture: <Palette className="w-8 h-8" />,
  dessin: <Pencil className="w-8 h-8" />,
  sculpture: <Gem className="w-8 h-8" />,
  gravure: <Printer className="w-8 h-8" />,
  'mixed-media': <Paintbrush className="w-8 h-8" />,
  technique: <Palette className="w-8 h-8" />,
  pigment: <Paintbrush className="w-8 h-8" />,
  medium: <Gem className="w-8 h-8" />,
  support: <Pencil className="w-8 h-8" />,
}

const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export default function CategoriesPage() {
  const { categories, isLoading, isError, refetch } = useCategories()
  const { fiches } = usePublishedFiches()
  const [query, setQuery] = useState('')

  // Les disciplines sont toujours listees ; une sous-categorie n'apparait que si elle contient des fiches publiees.
  const visibleCategories = useMemo(
    () => categories.filter((category) => category.isRoot || category.sheetCount > 0),
    [categories],
  )

  const filteredCategories = useMemo(() => {
    const normalized = normalize(query.trim())
    if (!normalized) return visibleCategories
    return visibleCategories.filter((category) =>
      normalize(category.name).includes(normalized)
      || normalize(category.description).includes(normalized)
      || fiches.some((fiche) =>
        fiche.categorySlug === category.slug
        && (normalize(fiche.title).includes(normalized)
          || normalize(fiche.summary).includes(normalized)
          || fiche.tags.some((tag) => normalize(tag).includes(normalized)))
      )
    )
  }, [visibleCategories, fiches, query])

  if (isLoading) return <AtelierLoading label="Chargement des catégories…" />
  if (isError) return <AtelierError onRetry={() => refetch()} />

  return (
    <div className="space-y-12 py-8">
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-xs text-muted-foreground font-mono">
          <Link href="/atelier" className="hover:text-accent">Atelier</Link>
          <span>/</span>
          <span className="text-foreground">Catégories</span>
        </div>

        <div className="space-y-4 border-b border-foreground/5 pb-6">
          <h1 className="font-serif text-3xl md:text-4xl font-medium tracking-tight">Catégories de savoirs</h1>
          <p className="text-muted-foreground text-sm max-w-2xl leading-relaxed">
            Chaque catégorie regroupe les fiches publiées par domaine. Les compteurs sont calculés automatiquement.
          </p>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Rechercher une catégorie ou une fiche…"
            className="w-full max-w-xl px-4 py-3 rounded-xl border border-foreground/10 bg-card text-sm outline-none focus:border-accent/40 focus:ring-1 focus:ring-accent/40"
          />
        </div>
      </div>

      {filteredCategories.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-foreground/10 py-14 text-center text-sm text-muted-foreground">
          Aucun résultat pour « {query} ».
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {filteredCategories.map((category) => (
            <Link
              key={category.slug}
              href={`/atelier/fiches?categorie=${encodeURIComponent(category.slug)}`}
              className="group flex items-start gap-5 p-6 rounded-2xl bg-card border border-foreground/5 hover:border-accent/40 shadow-sm hover:shadow-md transition-all duration-300"
            >
              <div className="flex-shrink-0 w-16 h-16 rounded-xl border border-accent/20 bg-accent/10 text-accent flex items-center justify-center">
                {CATEGORY_ICONS[category.slug] ?? <Palette className="w-8 h-8" />}
              </div>

              <div className="flex-1 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-lg group-hover:text-accent transition-colors">{category.name}</h3>
                  <span className="text-muted-foreground/40 group-hover:text-accent group-hover:translate-x-1 transition-all text-xl">→</span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {category.description || `Parcourir toutes les fiches publiées dans la catégorie ${category.name.toLowerCase()}.`}
                </p>
                <div className="text-[10px] uppercase font-bold tracking-wider text-accent pt-2">
                  {category.sheetCount} fiche{category.sheetCount > 1 ? 's' : ''}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
