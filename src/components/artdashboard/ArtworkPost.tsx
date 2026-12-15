'use client'

import AddToCartButton from '@/components/shop/AddToCartButton'
import { ShopOrdersService } from '@/lib/services/ShopOrdersService'
import { formatPrice } from '@/lib/utils'
import { useQuery } from '@tanstack/react-query'
import { useAuthStore } from '@/store/authStore'
import LikeButton from '@/components/shop/LikeButton'
import { SafeImage } from '@/components/ui/SafeImage'
import Link from 'next/link'
import { useState, useRef } from 'react'
import type { Work } from './types'
import { useTranslations } from 'next-intl'

interface ArtworkPostProps {
  work: Work
  artist: {
    name: string
    avatar?: string
    username?: string
    slug?: string
  }
  /** Si fourni → ouvre le modal (mode dashboard) */
  onClick?: () => void
  onDelete?: (id: string) => void
  onEdit?: (id: string) => void
  onSell?: (id: string) => void
  onChangeStatus?: (id: string, status: string) => void
  /** Si true → mode public : pas de modal, commentaires inline */
  inlineComments?: boolean
}

function MediaCell({ item, alt, showPlayButton = true }: { item: { type: 'image' | 'video'; url: string }; alt: string; showPlayButton?: boolean }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  
  if (item.type === 'image') {
    return (
      <SafeImage
        src={item.url}
        alt={alt}
        fill
        className="object-cover transition-transform duration-500 group-hover:scale-105"
      />
    )
  } else {
    return (
      <div 
        className="relative w-full h-full bg-black flex items-center justify-center group/cell overflow-hidden"
        onMouseEnter={() => {
          if (videoRef.current) {
            videoRef.current.play().catch(() => {})
          }
        }}
        onMouseLeave={() => {
          if (videoRef.current) {
            videoRef.current.pause()
            videoRef.current.currentTime = 0
          }
        }}
      >
        <video
          ref={videoRef}
          src={item.url}
          className="object-cover w-full h-full opacity-90 transition-transform duration-700 group-hover/cell:scale-105"
          preload="metadata"
          muted
          playsInline
          loop
        />
        {showPlayButton && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/15 group-hover/cell:bg-black/35 transition-colors duration-300">
            <div className="w-10 h-10 rounded-full bg-white/20 border border-white/30 flex items-center justify-center backdrop-blur-md shadow-md transform group-hover/cell:scale-110 transition-all duration-300">
              <svg className="w-4.5 h-4.5 text-white ml-0.5 fill-current" viewBox="0 0 24 24">
                <polygon points="5 3 19 12 5 21 5 3"/>
              </svg>
            </div>
          </div>
        )}
      </div>
    )
  }
}

export default function ArtworkPost({ work, artist, onClick, onDelete, onEdit, onSell, onChangeStatus, inlineComments = false }: ArtworkPostProps) {
  const t = useTranslations('Dashboard')
  const detailLink = `/${artist.slug || artist.username || 'gallery'}/gallery/${work.id}`
  const mainImage = work.imageUrls?.[0]
  const hasVideos = work.videoUrls && work.videoUrls.length > 0
  const mainVideo = work.videoUrls?.[0]
  const mediaItems = [
    ...(work.imageUrls || []).map(url => ({ type: 'image' as const, url })),
    ...(work.videoUrls || []).map(url => ({ type: 'video' as const, url }))
  ]
  const [expanded, setExpanded] = useState(false)
  // Une oeuvre mise en vente peut etre ajoutee au panier directement depuis le fil.
  const role = useAuthStore((state) => state.user?.role)
  const { data: products } = useQuery({
    queryKey: ['shop-global-products'],
    queryFn: () => ShopOrdersService.getGlobalProducts(),
    enabled: role !== 'ROLE_ARTIST',
  })
  const product = role === 'ROLE_ARTIST' ? undefined : products?.find((p) => p.artworkId === work.id)
  const [commentOpen, setCommentOpen] = useState(false)
  const [commentInput, setCommentInput] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const DESC_LIMIT = 150
  const isLongDesc = (work.desc?.length || 0) > DESC_LIMIT

  const handleCommentToggle = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (!inlineComments) {
      // Mode dashboard : ouvre le modal sur l'onglet commentaire
      onClick?.()
      return
    }
    setCommentOpen(prev => {
      if (!prev) setTimeout(() => inputRef.current?.focus(), 100)
      return !prev
    })
  }

  const handleSend = () => {
    if (!commentInput.trim()) return
    // TODO: appeler l'API de commentaire
    setCommentInput('')
    setCommentOpen(false)
  }

  return (
    <article className="bg-background border border-foreground/8 rounded-2xl overflow-hidden shadow-sm hover:shadow-lg transition-all duration-500 group flex flex-col">

      {/* ── Header: Profil ── */}
      <Link href={`/${artist.slug || artist.username || '#'}`} className="px-5 pt-5 pb-4 flex items-center gap-3 shrink-0 group/header">
        <div className="w-11 h-11 rounded-full bg-foreground/5 border border-foreground/10 flex items-center justify-center font-serif text-base font-semibold text-accent overflow-hidden shrink-0 group-hover/header:border-accent transition-colors">
          {artist.avatar ? (
            <SafeImage src={artist.avatar} alt={artist.name} width={44} height={44} sizes="44px" className="object-cover w-full h-full" />
          ) : (
            <span className="text-lg">{artist.name.charAt(0)}</span>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-serif text-sm font-semibold leading-tight text-foreground truncate group-hover/header:text-accent transition-colors">{artist.name}</div>
          <div className="text-[10px] text-foreground/40 mt-0.5 uppercase tracking-widest font-bold truncate">
            {artist.username ? `@${artist.username}` : ''}{artist.username && work.date ? ' · ' : ''}{work.date}
          </div>
        </div>
      </Link>

      {/* ── Body: Texte ── */}
      <div
        className={`px-5 pb-4 ${onClick ? 'cursor-pointer' : ''}`}
        onClick={onClick}
      >
        <Link 
          href={detailLink}
          onClick={(e) => {
            if (onClick) {
              e.preventDefault();
              onClick();
            }
          }}
        >
          <h2 className="font-serif text-lg font-semibold leading-snug mb-2 group-hover:text-accent transition-colors duration-300">
            {work.title}
          </h2>
        </Link>
        {work.desc && (
          <div>
            <p className={`text-[13px] text-foreground/60 leading-relaxed font-light ${!expanded && isLongDesc ? 'line-clamp-3' : ''}`}>
              {work.desc}
            </p>
            {isLongDesc && (
              <button
                onClick={e => { e.stopPropagation(); setExpanded(p => !p) }}
                className="mt-1.5 text-[10px] font-black uppercase tracking-widest text-accent hover:text-accent/70 transition-colors"
              >
                {expanded ? t('seeLess') : t('seeMore')}
              </button>
            )}
          </div>
        )}
        {work.tags && work.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-3">
            {work.tags.map(tTag => (
              <span key={tTag} className="text-[10px] font-bold text-accent/80 bg-accent/5 border border-accent/10 px-2.5 py-0.5 rounded-full uppercase tracking-widest">
                #{tTag.replace(/^#/, '')}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* ── Image(s) / Vidéo(s) ── */}
      {mediaItems.length > 0 ? (
        <Link
          href={detailLink}
          className={`px-4 pb-3 ${onClick ? 'cursor-pointer' : ''}`}
          onClick={(e) => {
            if (onClick) {
              e.preventDefault();
              onClick();
            }
          }}
        >
          <div className="relative w-full aspect-[4/3] overflow-hidden rounded-xl border border-foreground/8 bg-foreground/[0.03] group/video">
            {hasVideos && (
              <div className="absolute top-3 right-3 bg-black/60 text-white text-[9px] px-2.5 py-1 rounded-full uppercase tracking-widest font-bold backdrop-blur-md border border-white/10 z-10 flex items-center gap-1 shadow-md">
                <svg className="w-2.5 h-2.5 fill-current" viewBox="0 0 24 24">
                  <polygon points="5 3 19 12 5 21 5 3"/>
                </svg>
                <span>Vidéo</span>
              </div>
            )}

            {mediaItems.length === 1 ? (
              <MediaCell item={mediaItems[0]} alt={work.title} />
            ) : mediaItems.length === 2 ? (
              <div className="grid grid-cols-2 h-full gap-1">
                {mediaItems.map((item, i) => (
                  <div key={i} className="relative h-full">
                    <MediaCell item={item} alt={`${work.title} ${i + 1}`} />
                  </div>
                ))}
              </div>
            ) : mediaItems.length === 3 ? (
              <div className="grid grid-cols-2 h-full gap-1">
                <div className="relative h-full">
                  <MediaCell item={mediaItems[0]} alt={`${work.title} 1`} />
                </div>
                <div className="grid grid-rows-2 h-full gap-1">
                  <div className="relative h-full">
                    <MediaCell item={mediaItems[1]} alt={`${work.title} 2`} />
                  </div>
                  <div className="relative h-full">
                    <MediaCell item={mediaItems[2]} alt={`${work.title} 3`} />
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 grid-rows-2 h-full gap-1">
                {mediaItems.slice(0, 4).map((item, i) => (
                  <div key={i} className="relative h-full">
                    <MediaCell item={item} alt={`${work.title} ${i + 1}`} showPlayButton={i !== 3 || mediaItems.length <= 4} />
                    {i === 3 && mediaItems.length > 4 && (
                      <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px] flex items-center justify-center z-10">
                        <span className="text-white font-bold text-lg">+{mediaItems.length - 4}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </Link>
      ) : (
        <div
          className={`mx-4 mb-3 rounded-xl h-48 flex items-center justify-center ${onClick && !inlineComments ? 'cursor-pointer' : ''}`}
          style={{ background: work.bg }}
          onClick={!inlineComments ? onClick : undefined}
        >
          <span className="font-serif text-white/60 text-sm italic">{t("noImage")}</span>
        </div>
      )}

      {/* ── Footer: Actions ── */}
      {product && (
        <div className="flex flex-wrap items-center gap-3 px-5 py-3 border-t border-foreground/5">
          <span className="text-lg font-black text-accent">{formatPrice(product.price || 0)}</span>
          <AddToCartButton product={product} imageUrl={mainImage} artistName={artist.name} className="w-auto flex-1" />
        </div>
      )}

      <div className="px-5 py-3 border-t border-foreground/5 flex items-center gap-6 shrink-0">
        {work.artistId
          ? <LikeButton artistId={work.artistId} artworkId={work.id} count={work.likes} />
          : <span className="text-xs text-foreground/40">♥ {work.likes}</span>}

        <button
          onClick={handleCommentToggle}
          className={`flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-widest transition-colors ${
            commentOpen ? 'text-accent' : 'text-foreground/40 hover:text-foreground/70'
          }`}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
          </svg>
          {work.comments > 0 && <span>{work.comments}</span>}
        </button>

        <div className="ml-auto flex items-center gap-2">
          {work.status && (() => {
            const statusKeyMap: Record<string, string> = {
              DRAFT:     'status.draft',
              PUBLISHED: 'status.published',
              ON_SALE:   'status.onSale',
              SOLD:      'status.sold',
              ARCHIVED:  'status.archived',
            }
            const i18nKey = statusKeyMap[work.status]
            return (
              <span
                className={`text-[9px] font-black uppercase tracking-widest px-3 py-1.5 rounded-full border ${
                  work.status === 'PUBLISHED'
                    ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                    : work.status === 'ON_SALE'
                    ? 'bg-indigo-50 text-indigo-600 border-indigo-200'
                    : work.status === 'SOLD'
                    ? 'bg-amber-50 text-amber-600 border-amber-200'
                    : work.status === 'ARCHIVED'
                    ? 'bg-foreground/5 text-foreground/40 border-foreground/10'
                    : 'bg-foreground/5 text-foreground/50 border-foreground/10'
                }`}
              >
                {i18nKey ? t(i18nKey as any) : work.status}
              </span>
            )
          })()}

          {onEdit && (
            <button 
              onClick={(e) => { e.stopPropagation(); onEdit(work.id); }}
              className="p-2 text-foreground/40 hover:text-foreground transition-colors"
              title={t("edit")}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                <path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
              </svg>
            </button>
          )}

          {onSell && (
            <button 
              onClick={(e) => { e.stopPropagation(); onSell(work.id); }}
              className="p-2 text-foreground/40 hover:text-accent transition-colors"
              title={t("putOnSale")}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <path d="M16 10a4 4 0 0 1-8 0" />
              </svg>
            </button>
          )}

          {onDelete && (
            <button 
              onClick={(e) => {
                e.stopPropagation();
                onDelete(work.id);
              }}
              className="p-2 text-foreground/40 hover:text-rose-500 transition-colors"
              title={t("delete")}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M10 11v6M14 11v6" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* ── Zone de commentaire inline (mode public uniquement) ── */}
      {inlineComments && commentOpen && (
        <div className="px-5 pb-5 border-t border-foreground/5 pt-4 animate-in slide-in-from-top-2 duration-200">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-foreground/5 border border-foreground/10 flex items-center justify-center text-[11px] font-bold text-accent shrink-0">
              {artist.name.charAt(0)}
            </div>
            <div className="flex-1 flex items-center gap-2 bg-foreground/[0.03] border border-foreground/10 rounded-full px-4 py-2.5 focus-within:border-accent transition-colors">
              <input
                ref={inputRef}
                value={commentInput}
                onChange={e => setCommentInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSend()}
                placeholder={t("addCommentPlaceholder")}
                className="flex-1 bg-transparent outline-none text-[13px] text-foreground placeholder:text-foreground/30"
              />
            </div>
            <button
              onClick={handleSend}
              disabled={!commentInput.trim()}
              className="w-9 h-9 rounded-full bg-ink text-white flex items-center justify-center shrink-0 hover:bg-accent transition-colors shadow-md disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 24 24">
                <line x1="22" y1="2" x2="11" y2="13"/>
                <polygon points="22 2 15 22 11 13 2 9 22 2"/>
              </svg>
            </button>
          </div>
        </div>
      )}

    </article>
  )
}
