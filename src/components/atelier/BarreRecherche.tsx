'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useRouter } from '@/i18n/navigation'
import OnlineResults from './OnlineResults'
import { knowledgeApi } from '@/lib/atelier/api/knowledgeApi'
import { toFiche, toRoadmap } from '@/lib/atelier/mappers'

type SearchResult = {
  type: 'fiche' | 'roadmap'
  slug: string
  title: string
  subtitle: string
}

type Props = {
  placeholder?: string
}

const MAX_HITS_PER_TYPE = 6

export default function BarreRecherche({ placeholder = 'Rechercher…' }: Props) {
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResult[]>([])
  const [isOpen, setIsOpen] = useState(false)
  const [searched, setSearched] = useState('')
  const [focusedIndex, setFocusedIndex] = useState(-1)
  const inputRef = useRef<HTMLInputElement>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined)
  const wrapperRef = useRef<HTMLDivElement>(null)

  // Recherche cote serveur (fiches et roadmaps publiees), avec temporisation et annulation
  // des reponses obsoletes quand l'utilisateur continue de taper.
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)

    const q = query.trim()
    if (!q) {
      setResults([])
      setIsOpen(false)
      return
    }

    let cancelled = false
    debounceRef.current = setTimeout(async () => {
      try {
        const [sheets, roadmaps] = await Promise.all([
          knowledgeApi.listSheets({ q, size: MAX_HITS_PER_TYPE }),
          knowledgeApi.listRoadmaps(0, MAX_HITS_PER_TYPE, q),
        ])
        if (cancelled) return

        const hits: SearchResult[] = [
          ...sheets.content.map(toFiche).map((f) => ({
            type: 'fiche' as const, slug: f.slug, title: f.title, subtitle: f.question,
          })),
          ...roadmaps.content.map(toRoadmap).map((r) => ({
            type: 'roadmap' as const, slug: r.slug, title: r.title, subtitle: r.summary,
          })),
        ]
        setResults(hits)
        setSearched(q)
        setIsOpen(true)
        setFocusedIndex(-1)
      } catch {
        if (!cancelled) {
          setResults([])
          setIsOpen(false)
        }
      }
    }, 300)

    return () => {
      cancelled = true
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [query])

  // Close on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (!isOpen || results.length === 0) return
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setFocusedIndex((prev) => (prev < results.length - 1 ? prev + 1 : 0))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setFocusedIndex((prev) => (prev > 0 ? prev - 1 : results.length - 1))
      } else if (e.key === 'Enter' && focusedIndex >= 0) {
        e.preventDefault()
        const item = results[focusedIndex]
        if (item) {
          router.push(item.type === 'fiche' ? `/atelier/fiches/${item.slug}` : `/atelier/roadmaps/${item.slug}`)
          setIsOpen(false)
        }
      } else if (e.key === 'Escape') {
        setIsOpen(false)
        inputRef.current?.blur()
      }
    },
    [isOpen, results, focusedIndex, router],
  )

  const ficheCount = results.filter((r) => r.type === 'fiche').length
  const roadmapCount = results.filter((r) => r.type === 'roadmap').length

  return (
    <div ref={wrapperRef} className="relative w-full max-w-lg">
      <div
        className="flex items-center gap-2 bg-background border border-foreground/15 rounded-xl px-3 h-11 focus-within:border-accent/50 focus-within:ring-2 focus-within:ring-accent/15 transition-all duration-300 shadow-sm"
      >
        <span className="text-muted-foreground text-lg select-none">⌕</span>
        <input
          ref={inputRef}
          type="text"
          placeholder={placeholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => { if (query.trim() && searched) setIsOpen(true) }}
          className="border-none bg-transparent flex-1 outline-none text-sm font-inherit text-foreground placeholder:text-muted-foreground/60"
        />
        {query && (
          <button
            type="button"
            onClick={() => { setQuery(''); setResults([]); setIsOpen(false); inputRef.current?.focus() }}
            className="border-none bg-transparent cursor-pointer text-muted-foreground hover:text-foreground text-xs p-1"
            aria-label="Effacer la recherche"
          >
            ✕
          </button>
        )}
      </div>

      {isOpen && results.length === 0 && searched === query.trim() && (
        <div className="absolute top-[calc(100%+0.5rem)] left-0 right-0 z-[100] bg-popover text-popover-foreground border border-foreground/10 rounded-2xl shadow-xl max-h-[400px] overflow-y-auto">
          <p className="px-4 pt-3 text-sm font-semibold">Aucune fiche ni roadmap sur YowPainter pour « {searched} ».</p>
          <OnlineResults query={searched} />
        </div>
      )}

      {isOpen && results.length > 0 && (
        <div
          className="absolute top-[calc(100%+0.5rem)] left-0 right-0 z-[100] bg-popover text-popover-foreground border border-foreground/10 rounded-2xl shadow-xl max-h-[400px] overflow-y-auto backdrop-blur-md"
        >
          {/* Group: Fiches */}
          {ficheCount > 0 && (
            <div className="py-2">
              <div className="px-4 py-1 text-[10px] font-bold uppercase tracking-wider text-accent/90">
                Fiches ({ficheCount})
              </div>
              {results.filter((r) => r.type === 'fiche').map((item) => {
                const idx = results.indexOf(item)
                return (
                  <Link
                    key={`fiche-${item.slug}`}
                    href={`/atelier/fiches/${item.slug}`}
                    className={`block px-4 py-2 text-left transition-colors duration-200 ${
                      focusedIndex === idx ? 'bg-accent/10 border-l-2 border-accent pl-3.5' : 'border-l-2 border-transparent'
                    }`}
                    onMouseEnter={() => setFocusedIndex(idx)}
                    onClick={() => setIsOpen(false)}
                  >
                    <div className="font-semibold text-sm text-foreground">{item.title}</div>
                    <div className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{item.subtitle}</div>
                  </Link>
                )
              })}
            </div>
          )}

          {/* Group: Roadmaps */}
          {roadmapCount > 0 && (
            <div className="py-2 border-t border-foreground/5">
              <div className="px-4 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-500/90">
                Roadmaps ({roadmapCount})
              </div>
              {results.filter((r) => r.type === 'roadmap').map((item) => {
                const idx = results.indexOf(item)
                return (
                  <Link
                    key={`roadmap-${item.slug}`}
                    href={`/atelier/roadmaps/${item.slug}`}
                    className={`block px-4 py-2 text-left transition-colors duration-200 ${
                      focusedIndex === idx ? 'bg-emerald-500/10 border-l-2 border-emerald-500 pl-3.5' : 'border-l-2 border-transparent'
                    }`}
                    onMouseEnter={() => setFocusedIndex(idx)}
                    onClick={() => setIsOpen(false)}
                  >
                    <div className="font-semibold text-sm text-foreground">{item.title}</div>
                    <div className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{item.subtitle}</div>
                  </Link>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
