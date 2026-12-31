'use client'

import { useState } from 'react'
import { mixPigments } from '@/lib/atelier/kubelkaMunk'

export type Pigment = { color: string; parts: number }

export const BASE_PIGMENTS = [
  { name: 'Blanc de titane', color: '#f5f5f0' },
  { name: 'Jaune de cadmium', color: '#fdd10a' },
  { name: 'Ocre jaune', color: '#c8902f' },
  { name: 'Rouge de cadmium', color: '#d8261c' },
  { name: 'Alizarine cramoisie', color: '#8e1b32' },
  { name: 'Terre de Sienne brûlée', color: '#8a3b1f' },
  { name: 'Bleu outremer', color: '#2a3a9f' },
  { name: 'Bleu de Prusse', color: '#0f3a5f' },
  { name: 'Vert émeraude', color: '#0f7a5a' },
  { name: 'Noir d’ivoire', color: '#1d1b19' },
]

const MAX_PIGMENTS = 4
const MAX_PARTS = 10

export const nameOf = (color: string) => BASE_PIGMENTS.find((p) => p.color === color)?.name ?? color

type Props = {
  pigments: Pigment[]
  onChange: (pigments: Pigment[]) => void
  onUseColor: (color: string) => void
  onPickFromCanvas: () => void
}

/** Melangeur guide : 1) choisir les couleurs, 2) doser, 3) peindre avec le resultat. */
export default function ColorMixer({ pigments, onChange, onUseColor, onPickFromCanvas }: Props) {
  const [saved, setSaved] = useState<string[]>([])
  const total = pigments.reduce((sum, p) => sum + p.parts, 0)
  const result = pigments.length > 0 ? mixPigments(pigments) : null
  const full = pigments.length >= MAX_PIGMENTS

  function add(color: string) {
    const existing = pigments.findIndex((p) => p.color === color)
    if (existing >= 0) setParts(existing, pigments[existing].parts + 1)
    else if (!full) onChange([...pigments, { color, parts: 1 }])
  }

  function setParts(index: number, parts: number) {
    onChange(pigments.map((p, i) => (i === index ? { ...p, parts: Math.max(1, Math.min(MAX_PARTS, parts)) } : p)))
  }

  function use(color: string) {
    setSaved((current) => [color, ...current.filter((c) => c !== color)].slice(0, 8))
    onUseColor(color)
  }

  const step = 'text-xs font-bold uppercase tracking-wider text-[#5b3221]'
  const round = 'h-7 w-7 rounded-full border border-[#2a2019]/30 bg-white/60 text-base leading-none disabled:opacity-30'

  return (
    <div className="flex h-full w-full flex-col gap-4 overflow-y-auto bg-[#fff9f0] p-4">
      <section className="space-y-2">
        <h3 className={step}>1. Touchez les couleurs à mélanger</h3>
        <div className="grid grid-cols-5 gap-2">
          {BASE_PIGMENTS.map((pigment) => (
            <button
              key={pigment.color}
              type="button"
              onClick={() => add(pigment.color)}
              disabled={full && !pigments.some((p) => p.color === pigment.color)}
              className="flex flex-col items-center gap-1 text-center disabled:opacity-30"
            >
              <span className="h-10 w-10 rounded-full border-2 border-[#2a2019]/25 shadow-sm" style={{ backgroundColor: pigment.color }} />
              <span className="text-[10px] leading-tight">{pigment.name}</span>
            </button>
          ))}
        </div>
        <button type="button" onClick={onPickFromCanvas} className="rounded border border-[#2a2019]/25 bg-white/60 px-3 py-1.5 text-xs font-semibold">
          💧 Prendre une couleur sur ma toile
        </button>
      </section>

      <section className="space-y-2">
        <h3 className={step}>2. Dosez les quantités</h3>
        {pigments.length === 0 && (
          <p className="text-xs text-[#5b3221]/70">Aucune couleur choisie. Touchez deux couleurs ci-dessus pour commencer.</p>
        )}
        {pigments.map((pigment, index) => (
          <div key={pigment.color} className="flex items-center gap-2 text-xs">
            <span className="h-7 w-7 shrink-0 rounded-full border border-black/25" style={{ backgroundColor: pigment.color }} />
            <span className="min-w-0 flex-1 truncate">{nameOf(pigment.color)}</span>
            <button type="button" aria-label="Moins" className={round} disabled={pigment.parts <= 1} onClick={() => setParts(index, pigment.parts - 1)}>−</button>
            <span className="w-16 text-center font-bold">{pigment.parts} part{pigment.parts > 1 ? 's' : ''}</span>
            <button type="button" aria-label="Plus" className={round} disabled={pigment.parts >= MAX_PARTS} onClick={() => setParts(index, pigment.parts + 1)}>+</button>
            <span className="w-10 text-right text-[#5b3221]/70">{Math.round((pigment.parts / total) * 100)}%</span>
            <button type="button" aria-label={`Retirer ${nameOf(pigment.color)}`} className={round} onClick={() => onChange(pigments.filter((_, i) => i !== index))}>✕</button>
          </div>
        ))}
      </section>

      <section className="space-y-2">
        <h3 className={step}>3. Votre mélange</h3>
        <div className="flex items-center gap-3">
          <span
            aria-live="polite"
            aria-label={result ? `Résultat ${result}` : 'Pas encore de résultat'}
            className="h-20 w-20 shrink-0 rounded-2xl border-2 border-dashed border-[#2a2019]/25 shadow-inner"
            style={result ? { backgroundColor: result, borderStyle: 'solid' } : undefined}
          />
          <div className="space-y-2">
            <p className="font-mono text-sm">{result?.toUpperCase() ?? '—'}</p>
            <button
              type="button"
              disabled={!result}
              onClick={() => result && use(result)}
              className="rounded bg-[#2a2019] px-4 py-2 text-xs font-bold text-[#f4ece1] disabled:opacity-30"
            >
              🖌️ Peindre avec cette couleur
            </button>
            {pigments.length > 0 && (
              <button type="button" onClick={() => onChange([])} className="ml-2 text-xs underline">Vider</button>
            )}
          </div>
        </div>
        {saved.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-[#5b3221]">Mes mélanges :</span>
            {saved.map((color) => (
              <button key={color} type="button" title={color} onClick={() => onUseColor(color)} className="h-7 w-7 rounded-full border border-black/25" style={{ backgroundColor: color }} />
            ))}
          </div>
        )}
        <p className="text-[10px] text-[#5b3221]/60">Simulation à l’écran (Kubelka–Munk approché) : vos vrais pigments peuvent donner une nuance différente.</p>
      </section>
    </div>
  )
}
