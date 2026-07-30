'use client'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { Work, Article } from './types'
import { Edit2, ShoppingBag, Trash2, X } from 'lucide-react'
import Image from 'next/image'
import { useAuthStore } from '@/store/authStore'
import ArtworkCommentsPanel from '@/components/artwork/ArtworkCommentsPanel'

type Item = Work | Article
type Comment = { name: string; initials: string; text: string; time: string }

const SAMPLE: Comment[] = [
  { name: 'Sophie R.',  initials: 'SR', text: 'Absolument magnifique, cette profondeur est saisissante.',                        time: 'il y a 2h' },
  { name: 'Lucas M.',   initials: 'LM', text: "La technique est impeccable, j\u2019adore la façon dont la lumière est traitée.", time: 'il y a 5h' },
  { name: 'Amara D.',   initials: 'AD', text: 'Cela me touche beaucoup, merci pour ce partage.',                                 time: 'il y a 1j' },
  { name: 'Pierre L.',  initials: 'PL', text: 'Tu as encore surpassé toi-même avec cette œuvre.',                               time: 'il y a 2j' },
]

export default function PostModal({ dataset, initialIndex, onClose, onEdit, onSell, onDelete, mode = 'full' }: {
  dataset: Item[]; initialIndex: number; onClose: () => void; onEdit?: (item: any) => void; onSell?: (item: any) => void; onDelete?: (item: any) => void; mode?: 'full' | 'carousel'
}) {
  const [mounted, setMounted] = useState(false)
  const [idx, setIdx]         = useState(initialIndex)
  const [currentImgIdx, setCurrentImgIdx] = useState(0)
  const bodyRef               = useRef<HTMLDivElement>(null)
  const touchX                = useRef(0)
  const touchY                = useRef(0)
  const { user }              = useAuthStore()

  const item                  = dataset[idx] as any
  const mediaItems = [
    ...(item.imageUrls || (item.imageUrl ? [item.imageUrl] : [])).map((url: string) => ({ type: 'image' as const, url })),
    ...(item.videoUrls || []).map((url: string) => ({ type: 'video' as const, url }))
  ];

  const currentMedia = mediaItems[currentImgIdx];

  const displayName = user?.artistName || `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || 'Artiste'

  useEffect(() => {
    setMounted(true)
    setCurrentImgIdx(0) // Reset media index when switching artworks
    if (bodyRef.current) bodyRef.current.scrollTop = 0
  }, [idx, item])

  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      if (e.key === 'Escape')     onClose()
      if (e.key === 'ArrowLeft') {
        if (mediaItems.length > 1 && currentImgIdx > 0) {
          setCurrentImgIdx(p => p - 1)
        } else {
          go(-1)
        }
      }
      if (e.key === 'ArrowRight') {
        if (mediaItems.length > 1 && currentImgIdx < mediaItems.length - 1) {
          setCurrentImgIdx(p => p + 1)
        } else {
          go(1)
        }
      }
    }
    window.addEventListener('keydown', fn)
    return () => window.removeEventListener('keydown', fn)
  })

  const go = (dir: number) => {
    const n = idx + dir
    if (n >= 0 && n < dataset.length) {
      setIdx(n)
      setCurrentImgIdx(0)
    }
  }

  const goImg = (dir: number) => {
    if (mediaItems.length === 0) return
    const n = currentImgIdx + dir
    if (n >= 0 && n < mediaItems.length) setCurrentImgIdx(n)
  }

  const ArrowBtn = ({ dir }: { dir: -1 | 1 }) => (
    <button
      onClick={() => go(dir)}
      disabled={dir === -1 ? idx === 0 : idx === dataset.length - 1}
      className="hidden md:flex items-center justify-center w-10 h-10 rounded-full bg-white border border-black/10 shadow-sm hover:bg-cream transition-colors disabled:opacity-0 shrink-0"
    >
      <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
        {dir === -1
          ? <polyline points="15 18 9 12 15 6"/>
          : <polyline points="9 6 15 12 9 18"/>}
      </svg>
    </button>
  )

  if (!mounted) return null

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-xl flex items-center justify-center p-4"
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="flex items-center gap-4 w-full max-w-6xl justify-center">
        <ArrowBtn dir={-1} />

        {/* ── modal card ── */}
        <div className={`bg-background w-full ${mode === 'carousel' ? 'max-w-4xl' : 'max-w-5xl'} rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 flex flex-col md:flex-row h-full ${mode === 'carousel' ? 'md:h-[75vh]' : 'md:h-[85vh]'} max-h-[90vh]`}>

          {/* LEFT — image container */}
          <div
            className={`w-full ${mode === 'carousel' ? 'md:w-full' : 'md:w-1/2'} bg-foreground/5 relative flex items-center justify-center shrink-0 min-h-[300px] group/img overflow-hidden`}
            onTouchStart={e => { 
              touchX.current = e.touches[0].clientX
              touchY.current = e.touches[0].clientY 
            }}
            onTouchEnd={e => { 
              const dx = e.changedTouches[0].clientX - touchX.current;
              const dy = e.changedTouches[0].clientY - touchY.current;
              
              if (Math.abs(dx) > 50) {
                // Horizontal swipe -> scroll media of the SAME artwork
                if (mediaItems.length > 1) {
                  goImg(dx > 0 ? -1 : 1)
                }
              } else if (Math.abs(dy) > 50) {
                // Vertical swipe -> change artwork
                go(dy > 0 ? -1 : 1)
              }
            }}
          >
            {/* Close button for carousel mode */}
            {mode === 'carousel' && (
              <button onClick={onClose} className="absolute top-4 right-4 w-10 h-10 rounded-full bg-black/50 backdrop-blur-md flex items-center justify-center text-white hover:bg-black/70 transition-colors z-50">
                <X size={20} />
              </button>
            )}

            {/* Background Blur Effect (Ultra-premium) */}
            {currentMedia && currentMedia.type === 'image' && (
              <div className="absolute inset-0 z-0 overflow-hidden">
                <Image 
                  src={currentMedia.url} 
                  alt="" 
                  fill 
                  className="object-cover blur-[100px] scale-125 opacity-60 transition-all duration-1000" 
                />
                <div className="absolute inset-0 bg-black/10" />
              </div>
            )}

            {/* Main Media Container */}
            {currentMedia ? (
              <div className="relative w-full h-full flex items-center justify-center overflow-hidden z-10 p-8">
                {currentMedia.type === 'image' ? (
                  <Image 
                    key={currentMedia.url}
                    src={currentMedia.url} 
                    alt={item.title} 
                    fill 
                    sizes="50vw"
                    className="object-contain p-4 drop-shadow-[0_20px_50px_rgba(0,0,0,0.3)] animate-in fade-in zoom-in-95 duration-500" 
                  />
                ) : (
                  <video 
                    key={currentMedia.url}
                    src={currentMedia.url} 
                    controls 
                    playsInline 
                    className="max-h-full max-w-full rounded-xl shadow-2xl z-20 animate-in fade-in zoom-in-95 duration-500" 
                    preload="metadata"
                  />
                )}
                
                {/* Internal Navigation Buttons */}
                {mediaItems.length > 1 && (
                  <>
                    <button 
                      onClick={(e) => { e.stopPropagation(); goImg(-1); }}
                      disabled={currentImgIdx === 0}
                      className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-white opacity-0 group-hover/img:opacity-100 transition-all hover:bg-white/20 disabled:hidden z-30"
                    >
                      <svg viewBox="0 0 24 24" className="w-5 h-5"><polyline points="15 18 9 12 15 6" fill="none" stroke="currentColor" strokeWidth={2.5} /></svg>
                    </button>
                    <button 
                      onClick={(e) => { e.stopPropagation(); goImg(1); }}
                      disabled={currentImgIdx === mediaItems.length - 1}
                      className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-white opacity-0 group-hover/img:opacity-100 transition-all hover:bg-white/20 disabled:hidden z-30"
                    >
                      <svg viewBox="0 0 24 24" className="w-5 h-5"><polyline points="9 6 15 12 9 18" fill="none" stroke="currentColor" strokeWidth={2.5} /></svg>
                    </button>
                    
                    {/* Dots Indicators */}
                    <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-1.5 z-30">
                      {mediaItems.map((_: any, i: number) => (
                        <div 
                          key={i} 
                          className={`h-1 rounded-full transition-all duration-300 ${i === currentImgIdx ? 'w-6 bg-white' : 'w-1.5 bg-white/30'}`} 
                        />
                      ))}
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div className="absolute inset-0 flex items-center justify-center font-display text-xl text-white/40"
                   style={{ background: item.bg }}>
                {item.title}
              </div>
            )}

            <div className="absolute top-4 left-4 bg-black/40 text-white/90 text-[10px] px-3 py-1 rounded-full uppercase tracking-[0.2em] backdrop-blur-md border border-white/10 z-20 font-bold">
              {currentMedia?.type === 'video' ? '▶ Vidéo' : 'Œuvre'}
            </div>
          </div>

          {/* RIGHT — info panel */}
          {mode !== 'carousel' && (
          <div className="w-full md:w-1/2 flex flex-col h-full overflow-hidden bg-background">

            {/* header auteur */}
            <div className="px-6 py-5 border-b border-foreground/10 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-foreground/5 flex items-center justify-center font-display text-base font-semibold text-accent shrink-0 overflow-hidden border border-foreground/10">
                  {user?.profilePictureUrl ? (
                    <Image src={user.profilePictureUrl} alt="" width={40} height={40} className="object-cover" />
                  ) : (
                    displayName.charAt(0)
                  )}
                </div>
                <div>
                  <div className="font-serif text-lg font-semibold leading-tight">{displayName}</div>
                  <div className="text-[10px] text-foreground/40 mt-0.5 uppercase tracking-widest">
                    @{user?.email?.split('@')[0]} · {item.date} · {idx + 1}/{dataset.length}
                  </div>
                </div>
              </div>
              <button onClick={onClose}
                      className="w-10 h-10 rounded-full bg-foreground/5 flex items-center justify-center hover:bg-foreground/10 transition-colors shrink-0">
                <X size={20} />
              </button>
            </div>

            {/* scrollable — titre + desc + tags + commentaires */}
            <div ref={bodyRef} className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
              <div>
                <h2 className="font-serif text-2xl font-semibold leading-snug mb-3">{item.title}</h2>
                <p className="text-sm leading-relaxed text-foreground/70 font-light mb-4">{item.desc}</p>
                <div className="flex flex-wrap gap-2">
                  {(item.tags || []).map((t: string, i: number) => (
                    <span key={t} className="flex items-center gap-1.5 px-3 py-1 bg-foreground/5 text-foreground/70 text-[11px] rounded-full border border-foreground/10 uppercase tracking-wider font-bold">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
              
              {item.type !== 'Article' && item.id && (
                <>
                  <div className="border-t border-foreground/10"/>
                  {/* Réactions + commentaires + réponses adossés au module ratings du kernel */}
                  <ArtworkCommentsPanel artworkId={item.id} />
                </>
              )}
            </div>

            {/* ── Footer: Admin Actions (Artist Only) ── */}
            {onEdit && item.type !== 'Article' && (
              <div className="px-6 py-5 border-t border-foreground/10 flex flex-col gap-4 shrink-0 bg-foreground/[0.02]">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-bold text-foreground/40 uppercase tracking-[0.2em]">Statut de l'œuvre</label>
                  <span
                    className={`text-[9px] font-black uppercase tracking-widest px-3 py-1.5 rounded-full border ${
                      item.status === 'PUBLISHED'
                        ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                        : item.status === 'ON_SALE'
                        ? 'bg-indigo-50 text-indigo-600 border-indigo-200'
                        : item.status === 'SOLD'
                        ? 'bg-amber-50 text-amber-600 border-amber-200'
                        : item.status === 'ARCHIVED'
                        ? 'bg-foreground/5 text-foreground/40 border-foreground/10'
                        : 'bg-foreground/5 text-foreground/50 border-foreground/10'
                    }`}
                  >
                    {item.status || 'DRAFT'}
                  </span>
                </div>
                
                <div className="flex gap-2.5">
                  <button 
                    onClick={() => onEdit?.(item)}
                    className="flex-1 py-2.5 px-3 border border-foreground/10 rounded-full text-[10px] font-bold uppercase tracking-widest hover:bg-foreground hover:text-white transition-all flex items-center justify-center gap-1.5 bg-white shadow-sm text-foreground/80"
                  >
                    <Edit2 size={14} /> <span className="hidden sm:inline">Modifier</span>
                  </button>
                  <button 
                    onClick={() => onSell?.(item)}
                    className="flex-[1.2] py-2.5 px-3 bg-ink text-white rounded-full text-[10px] font-bold uppercase tracking-widest shadow-md hover:bg-accent hover:shadow-lg transition-all flex items-center justify-center gap-1.5"
                  >
                    <ShoppingBag size={14} /> Boutique
                  </button>
                  {onDelete && (
                    <button 
                      onClick={() => onDelete(item)}
                      className="flex-1 py-2.5 px-3 border border-red-100 bg-red-50 text-red-600 rounded-full text-[10px] font-bold uppercase tracking-widest hover:bg-red-600 hover:text-white transition-all flex items-center justify-center gap-1.5 shadow-sm"
                    >
                      <Trash2 size={14} /> <span className="hidden sm:inline">Supprimer</span>
                    </button>
                  )}
                </div>
              </div>
            )}

          </div>
          )}
        </div>

        <ArrowBtn dir={1} />
      </div>
    </div>,
    document.body
  )
}
