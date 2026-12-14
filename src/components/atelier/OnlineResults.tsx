'use client'

import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useLocale } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { knowledgeApi } from '@/lib/atelier/api/knowledgeApi'
import { useAuthStore } from '@/store/authStore'

/**
 * Complement de recherche affiche quand la plateforme n'a rien : les utilisateurs
 * connectes voient des articles en ligne, les autres sont invites a se connecter.
 */
export default function OnlineResults({ query }: { query: string }) {
  const locale = useLocale()
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const [debounced, setDebounced] = useState(query.trim())

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query.trim()), 500)
    return () => clearTimeout(timer)
  }, [query])

  const enabled = isAuthenticated && debounced.length >= 2 && debounced.length <= 100
  const { data, isFetching, isError } = useQuery({
    queryKey: ['atelier', 'online-search', locale, debounced],
    queryFn: () => knowledgeApi.searchOnline(debounced, locale),
    enabled,
    staleTime: 5 * 60_000,
    retry: false,
    meta: { suppressError: true },
  })

  if (!isAuthenticated) {
    return (
      <p className="px-4 py-3 text-sm text-muted-foreground">
        <Link href="/login" className="font-semibold text-accent underline">Connectez-vous</Link>
        {' '}pour chercher aussi ce sujet en ligne.
      </p>
    )
  }
  if (!enabled) return null

  return (
    <div className="py-2 text-left">
      <div className="px-4 py-1 text-[10px] font-bold uppercase tracking-wider text-accent/90">
        Trouvé en ligne · hors plateforme, non vérifié par nos peintres
      </div>
      {isFetching && <p className="px-4 py-2 text-sm text-muted-foreground">Recherche en ligne…</p>}
      {isError && <p className="px-4 py-2 text-sm text-rose-600">La recherche en ligne est indisponible.</p>}
      {!isFetching && data?.length === 0 && (
        <p className="px-4 py-2 text-sm text-muted-foreground">Aucun résultat en ligne non plus.</p>
      )}
      {!isFetching && data?.map((item) => (
        <a
          key={item.url}
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className="block px-4 py-2 transition-colors hover:bg-accent/10"
        >
          <span className="block text-sm font-semibold text-foreground">{item.title} ↗</span>
          <span className="mt-0.5 block text-xs text-muted-foreground line-clamp-2">{item.excerpt}</span>
          <span className="mt-0.5 block text-[10px] uppercase tracking-wider text-muted-foreground/70">{item.source}</span>
        </a>
      ))}
    </div>
  )
}
