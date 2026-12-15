'use client'

import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { BASE_PIGMENTS } from './ColorMixer'
import { exerciseApi, type ExerciseSubmission, type ExerciseTarget } from '@/lib/atelier/api/exerciseApi'

const KIND_LABELS = { DRAWING: 'Dessin', LINE: 'Traits', MIX: 'Mélange' }

type Props = {
  target: ExerciseTarget
  slug: string
  /** Travail en cours : la toile (fond transparent) et le melange dose. */
  getSubmission: () => ExerciseSubmission | null
  onNewCanvas: () => void
  onPickColor: (color: string) => void
}

/** Devoir de la fiche ouverte, avec sa correction. A monter avec `key={slug}`. */
export default function ExercisePanel({ target, slug, getSubmission, onNewCanvas, onPickColor }: Props) {
  const [open, setOpen] = useState(true)
  const exercise = useQuery({
    queryKey: ['atelier', 'exercise', target, slug],
    queryFn: () => exerciseApi.get(target, slug),
    staleTime: Infinity,
    retry: false,
    meta: { suppressError: true },
  })
  const review = useMutation({
    mutationFn: (submission: ExerciseSubmission) => exerciseApi.review(target, slug, submission),
    meta: { suppressError: true },
  })

  function finish() {
    const submission = getSubmission()
    if (submission) review.mutate(submission)
  }

  const result = review.data

  return (
    <section className="shrink-0 border-b border-black/15 bg-[#fff3df] text-xs">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex w-full items-center gap-2 px-3 py-2 text-left font-bold text-[#5b3221]"
      >
        <span>📝 {target === 'roadmaps' ? 'Exercice final' : 'Votre devoir'}{exercise.data ? ` · ${KIND_LABELS[exercise.data.kind]}` : ''}</span>
        <span className="ml-auto">{open ? '▲ Réduire' : '▼ Voir'}</span>
      </button>

      {open && (
        <div className="space-y-2 px-3 pb-3">
          {exercise.isLoading && <p>Préparation de l’exercice…</p>}
          {exercise.isError && <p className="text-rose-700">Impossible de préparer l’exercice.</p>}

          {exercise.data && (
            <>
              <p className="text-sm font-bold">{exercise.data.title}</p>
              <ol className="list-decimal space-y-0.5 pl-4 text-sm">
                {exercise.data.instructions.split('\n').map((step) => <li key={step}>{step}</li>)}
              </ol>
              {exercise.data.colors.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold">
                    {exercise.data.kind === 'MIX' ? 'Pigments :' : 'Couleurs (cliquez pour prendre) :'}
                  </span>
                  {BASE_PIGMENTS.filter((p) => exercise.data.colors.includes(p.name)).map((pigment) => (
                    <button
                      key={pigment.name}
                      type="button"
                      disabled={exercise.data.kind === 'MIX'}
                      onClick={() => onPickColor(pigment.color)}
                      className="flex items-center gap-1.5 rounded-full border border-[#2a2019]/25 bg-white py-1 pl-1 pr-3"
                    >
                      <span className="h-5 w-5 rounded-full border border-black/25" style={{ backgroundColor: pigment.color }} />
                      {pigment.name}
                    </button>
                  ))}
                </div>
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={finish}
                  disabled={review.isPending}
                  className="rounded bg-[#2a2019] px-4 py-2 font-bold text-[#f4ece1] disabled:opacity-50"
                >
                  {review.isPending ? 'Correction en cours…' : '✅ Terminer'}
                </button>
                <button
                  type="button"
                  onClick={() => { review.reset(); onNewCanvas() }}
                  className="rounded border border-[#2a2019]/25 px-3 py-2"
                >
                  Nouvelle toile
                </button>
              </div>
            </>
          )}

          {review.isError && <p role="alert" className="text-rose-700">La correction a échoué. Réessayez.</p>}

          {result && (
            <div role="status" className="space-y-1.5 rounded-lg border border-[#9d6a3b]/40 bg-white/70 p-3">
              <p className="text-sm font-bold">Note : {result.score}/100</p>
              <p>{result.appreciation}</p>
              <p><strong>Compréhension :</strong> {result.comprehension}</p>
              {result.strengths.map((item) => <p key={item}>✔ {item}</p>)}
              {result.improvements.map((item) => <p key={item}>➜ {item}</p>)}
              <p className="text-[10px] text-[#5b3221]/60">
                {result.byAi
                  ? 'Correction par IA : un avis pour progresser, pas un jugement définitif.'
                  : 'Contrôle automatique : il mesure la consigne (surface, traits, valeurs, pigments), pas la qualité artistique.'}
              </p>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
