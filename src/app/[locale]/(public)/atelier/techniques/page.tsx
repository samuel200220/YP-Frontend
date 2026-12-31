'use client'

import { Link } from '@/i18n/navigation'
import { usePublishedFiches, useTechniques } from '@/lib/atelier/hooks'
import { AtelierError, AtelierLoading } from '@/components/atelier/AtelierState'
import { Palette, Paintbrush, Gem, Pencil, Wind, Square, Sparkles, Ruler, ChevronRight } from 'lucide-react'
import { useMemo, useState } from 'react'

const TECHNIQUE_ICONS: Record<string, React.ReactNode> = {
  glacis: <Palette className="w-5 h-5" />,
  imprimature: <Paintbrush className="w-5 h-5" />,
  impasto: <Gem className="w-5 h-5" />,
  frottis: <Pencil className="w-5 h-5" />,
  sfumato: <Wind className="w-5 h-5" />,
  grisaille: <Square className="w-5 h-5 fill-current/10" />,
  'vernis-a-retoucher': <Sparkles className="w-5 h-5" />,
  'preparation-du-support': <Ruler className="w-5 h-5" />
}

export default function TechniquesPage() {
  const { techniques, isLoading, isError, refetch } = useTechniques()
  const { fiches: publishedFiches } = usePublishedFiches()
  const [query, setQuery] = useState('')
  const [selectedLevel, setSelectedLevel] = useState<'Débutant' | 'Intermédiaire' | 'Avancé' | null>(null)

  const normalizeSearchText = (value: string) =>
    value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

  const filteredTechniques = useMemo(() => {
    const normalizedQuery = normalizeSearchText(query.trim())

    return techniques.filter((technique) => {
      const linkedFiche = technique.ficheSlug ? publishedFiches.find((fiche) => fiche.slug === technique.ficheSlug) : undefined
      const searchableText = normalizeSearchText([
        technique.name,
        technique.description,
        technique.level,
        linkedFiche?.title,
        linkedFiche?.question,
        linkedFiche?.summary,
        linkedFiche?.category,
        linkedFiche?.tool,
        ...(linkedFiche?.tags ?? []),
        ...(linkedFiche?.sections.flatMap((section) => [section.title, ...section.paragraphs]) ?? []),
      ].filter(Boolean).join(' '))

      const matchesQuery = !normalizedQuery || searchableText.includes(normalizedQuery)
      const matchesLevel = selectedLevel ? technique.level === selectedLevel : true
      return matchesQuery && matchesLevel
    })
  }, [query, selectedLevel, techniques, publishedFiches])

  if (isLoading) return <AtelierLoading />
  if (isError) return <AtelierError onRetry={() => refetch()} />

  return (
    <div className="space-y-12 py-8">
      {/* Breadcrumb & Header */}
      <div className="space-y-4">
        <nav className="flex items-center gap-3 text-[10px] uppercase tracking-[0.3em] font-bold text-foreground/30">
          <Link href="/atelier" className="hover:text-accent transition-colors">Atelier</Link>
          <ChevronRight className="w-3 h-3" />
          <span className="text-accent">Techniques</span>
        </nav>
        
        <div className="space-y-2 border-b border-foreground/5 pb-6">
          <span className="text-xs uppercase tracking-[0.2em] font-bold text-accent">Savoir-faire</span>
          <h1 className="font-serif text-3xl md:text-4xl font-medium tracking-tight">Techniques picturales</h1>
          <p className="text-muted-foreground text-sm max-w-2xl leading-relaxed">
            Les techniques sont des savoir-faire spécifiques décrits dans nos fiches. Chaque fiche peut traiter d'une ou plusieurs techniques — apprenez-les, maîtrisez-les et combinez-les.
          </p>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        {/* Search Bar */}
        <div className="relative flex-1">
          <input 
            type="text" 
            placeholder="Rechercher une technique..." 
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full px-4 py-2 text-sm rounded-full bg-card border border-foreground/10 focus:ring-1 focus:ring-accent focus:outline-none placeholder:text-muted-foreground"
          />
        </div>

        {/* Level Filter */}
        <div className="flex gap-2">
          <button 
            onClick={() => setSelectedLevel('Débutant')} 
            className={`px-3 py-1 text-xs font-bold rounded-full transition-all duration-300 ${selectedLevel === 'Débutant' ? 'bg-accent text-accent-foreground' : 'bg-foreground/5 text-muted-foreground hover:bg-foreground/10'}`}
          >
            Débutant
          </button>
          <button 
            onClick={() => setSelectedLevel('Intermédiaire')} 
            className={`px-3 py-1 text-xs font-bold rounded-full transition-all duration-300 ${selectedLevel === 'Intermédiaire' ? 'bg-accent text-accent-foreground' : 'bg-foreground/5 text-muted-foreground hover:bg-foreground/10'}`}
          >
            Intermédiaire
          </button>
          <button 
            onClick={() => setSelectedLevel('Avancé')} 
            className={`px-3 py-1 text-xs font-bold rounded-full transition-all duration-300 ${selectedLevel === 'Avancé' ? 'bg-accent text-accent-foreground' : 'bg-foreground/5 text-muted-foreground hover:bg-foreground/10'}`}
          >
            Avancé
          </button>
          <button 
            onClick={() => setSelectedLevel(null)} 
            className={`px-3 py-1 text-xs font-bold rounded-full transition-all duration-300 ${selectedLevel === null ? 'bg-accent text-accent-foreground' : 'bg-foreground/5 text-muted-foreground hover:bg-foreground/10'}`}
          >
            Tous les niveaux
          </button>
        </div>
      </div>

      {/* Grid */}
      {filteredTechniques.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-foreground/10 py-14 text-center space-y-3">
          <p className="text-sm text-muted-foreground">
            Aucune technique ne correspond à « {query || 'votre sélection'} ».
          </p>
          <button
            type="button"
            onClick={() => { setQuery(''); setSelectedLevel(null) }}
            className="px-4 py-2 rounded-lg bg-accent text-accent-foreground text-xs font-bold"
          >
            Réinitialiser la recherche
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredTechniques.map((technique) => {
            const ficheSlug = technique.ficheSlug
            return (
              <div
                key={technique.slug}
                className="flex flex-col bg-card border border-foreground/5 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all duration-300 gap-4"
              >
                <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center text-accent border border-accent/20">
                  {TECHNIQUE_ICONS[technique.slug] ?? <Palette className="w-5 h-5" />}
                </div>

                <div className="flex-1 space-y-2">
                  <h3 className="font-bold text-lg">{technique.name}</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">{technique.description}</p>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-foreground/5 mt-auto">
                  <span className="px-2 py-0.5 text-[9px] font-bold rounded bg-foreground/5 text-muted-foreground uppercase tracking-wider">
                    {technique.level}
                  </span>

                  {ficheSlug ? (
                    <Link href={`/atelier/fiches/${ficheSlug}`} className="text-xs font-bold text-accent hover:underline">
                      Voir la fiche &rarr;
                    </Link>
                  ) : (
                    <span className="text-xs text-muted-foreground/60 italic font-medium">Fiche à venir</span>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
