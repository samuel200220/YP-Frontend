'use client'

import { useQuery } from '@tanstack/react-query'
import { Link } from '@/i18n/navigation'
import { ArtworksService } from '@/lib/services/ArtworksService'
import { AtelierError, AtelierLoading } from '@/components/atelier/AtelierState'
import { Palette, User } from 'lucide-react'

const TECHNIQUE_LABELS: Record<string, string> = {
  OIL: 'Huile',
  ACRYLIC: 'Acrylique',
  WATERCOLOR: 'Aquarelle',
  GOUACHE: 'Gouache',
  PASTEL: 'Pastel',
  CHARCOAL: 'Fusain',
  PENCIL: 'Crayon',
  MIXED_MEDIA: 'Technique mixte',
  OTHER: 'Autre',
}

export default function OeuvresPage() {
  const { data: oeuvres = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['atelier', 'public-artworks'],
    queryFn: () => ArtworksService.getLatestArtworks(),
  })

  if (isLoading) return <AtelierLoading label="Chargement des œuvres de la communauté…" />
  if (isError) return <AtelierError onRetry={() => refetch()} />

  return (
    <div className="space-y-12 py-8">
      {/* Breadcrumb & Header */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-xs text-muted-foreground font-mono">
          <Link href="/atelier" className="hover:text-accent">Atelier</Link>
          <span>/</span>
          <span className="text-foreground">Œuvres</span>
        </div>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-foreground/5 pb-6">
          <div className="space-y-2">
            <span className="text-xs uppercase tracking-[0.2em] font-bold text-accent">Galerie Exposition</span>
            <h1 className="font-serif text-3xl md:text-4xl font-medium tracking-tight">Exposition d&apos;œuvres</h1>
            <p className="text-muted-foreground text-sm max-w-2xl leading-relaxed">
              Découvrez les créations publiées par les peintres de la communauté — une vitrine de savoir-faire technique et de sensibilité artistique.
            </p>
          </div>
          <Link
            href="/galerie"
            className="text-sm font-semibold text-accent hover:underline shrink-0"
          >
            Ouvrir la galerie complète &rarr;
          </Link>
        </div>
      </div>

      {/* Grid */}
      {oeuvres.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-foreground/10 py-14 text-center space-y-3">
          <p className="text-sm text-muted-foreground italic">
            Aucune œuvre publiée pour le moment.
          </p>
          <Link
            href="/atelier/fiches"
            className="inline-block px-4 py-2 rounded-lg bg-accent text-accent-foreground text-xs font-bold"
          >
            Explorer les fiches techniques
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {oeuvres.map((oeuvre) => {
            const cover = oeuvre.imageUrls?.[0]
            const dateRaw = oeuvre.publishedAt || oeuvre.createdAt
            const year = dateRaw ? new Date(dateRaw).getFullYear() : null
            const techniqueLabel = oeuvre.technique ? (TECHNIQUE_LABELS[oeuvre.technique] ?? oeuvre.technique) : null

            return (
              <Link
                key={oeuvre.id}
                href="/galerie"
                className="group block bg-card border border-foreground/5 rounded-2xl overflow-hidden shadow-sm hover:shadow-lg transition-all duration-500"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-muted">
                  {cover ? (
                    <img
                      src={cover}
                      alt={oeuvre.title || 'Œuvre'}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-accent/10 to-amber-500/10">
                      <Palette className="w-10 h-10 text-accent/60" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                    <span className="px-4 py-2 bg-white text-black font-serif text-xs rounded-full shadow">
                      Voir dans la galerie
                    </span>
                  </div>
                </div>

                <div className="p-5 space-y-2">
                  <h3 className="font-serif text-lg font-bold truncate group-hover:text-accent transition-colors">
                    {oeuvre.title || 'Sans titre'}
                  </h3>
                  <p className="text-xs text-accent font-medium flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5" /> {oeuvre.artistName || 'Artiste YowPainter'}
                  </p>
                  {(techniqueLabel || year) && (
                    <p className="text-[11px] text-muted-foreground">
                      {[techniqueLabel, year].filter(Boolean).join(' · ')}
                    </p>
                  )}
                </div>
              </Link>
            )
          })}
        </div>
      )}

      {/* Footer Note */}
      <div className="text-center p-6 bg-accent/5 rounded-2xl border border-accent/10 max-w-xl mx-auto mt-8">
        <p className="text-xs text-muted-foreground">
          Envie de publier vos propres œuvres ?{' '}
          <Link href="/artdashboard" className="text-accent font-semibold underline">
            Accédez à votre tableau de bord artiste
          </Link>
          .
        </p>
      </div>
    </div>
  )
}
