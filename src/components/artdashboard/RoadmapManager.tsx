'use client'

import { useMemo, useState, type ReactNode } from 'react'
import { Archive, ArrowDown, ArrowUp, ChevronDown, Edit3, Plus, RotateCcw, Trash2, Undo2, X } from 'lucide-react'
import ConfirmModal from '@/components/ui/ConfirmModal'
import { BASE_PIGMENTS } from '@/components/atelier/ColorMixer'
import { artistRoadmapApi } from '@/lib/atelier/api/artistApi'
import type {
  ExerciseInput,
  ExerciseKind,
  KnowledgeContentStatus,
  KnowledgeLevel,
  KnowledgeRoadmap,
  KnowledgeRoadmapRequest,
  KnowledgeSheet,
} from '@/lib/atelier/api/types'
import {
  apiErrorMessage,
  useMyRoadmaps,
  usePublishedSheetsCatalog,
  useRoadmapAction,
  useSaveRoadmap,
} from '@/lib/atelier/artistHooks'
import { useCategories } from '@/lib/atelier/hooks'

type StepForm = {
  title: string
  description: string
  sheetIds: string[]
}

type ExerciseForm = {
  kind: ExerciseKind
  title: string
  steps: string
  colors: string[]
  minItems: number
}

type RoadmapForm = {
  title: string
  summary: string
  audience: string
  durationLabel: string
  level: KnowledgeLevel
  categoryId: string
  steps: StepForm[]
  exercise: ExerciseForm
}

const LEVELS: { value: KnowledgeLevel; label: string }[] = [
  { value: 'BEGINNER', label: 'Débutant' },
  { value: 'INTERMEDIATE', label: 'Intermédiaire' },
  { value: 'ADVANCED', label: 'Avancé' },
  { value: 'ALL_LEVELS', label: 'Tous niveaux' },
]

const STATUS_LABELS: Record<KnowledgeContentStatus, string> = {
  DRAFT: 'Brouillon',
  REVIEW: 'En révision',
  PUBLISHED: 'Publié',
  REJECTED: 'Rejeté',
  ARCHIVED: 'Archivé',
}

const STATUS_STYLES: Record<KnowledgeContentStatus, string> = {
  DRAFT: 'border-foreground/10 text-foreground/60',
  REVIEW: 'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400',
  PUBLISHED: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  REJECTED: 'border-red-500/30 bg-red-500/10 text-red-500',
  ARCHIVED: 'border-foreground/10 text-foreground/40',
}

const FIELD =
  'w-full rounded-lg border border-foreground/10 bg-foreground/[0.03] px-3 py-2.5 text-sm text-foreground ' +
  'placeholder:text-foreground/30 outline-none transition-colors focus:border-accent focus:ring-2 focus:ring-accent/20'

const ACTION_BUTTON =
  'flex items-center gap-1.5 px-3 py-2 rounded-lg border border-foreground/10 text-xs hover:border-accent hover:text-accent'

const emptyStep = (): StepForm => ({ title: '', description: '', sheetIds: [] })
const emptyExercise = (): ExerciseForm => ({ kind: 'DRAWING', title: '', steps: '', colors: [], minItems: 3 })

const emptyForm = (): RoadmapForm => ({
  title: '',
  summary: '',
  audience: '',
  durationLabel: '',
  level: 'BEGINNER',
  categoryId: '',
  steps: [emptyStep()],
  exercise: emptyExercise(),
})

function roadmapToForm(roadmap: KnowledgeRoadmap): RoadmapForm {
  const steps: StepForm[] = (roadmap.steps ?? []).map((step) => ({
    title: step.title,
    description: step.description ?? '',
    sheetIds: (step.sheets ?? []).map((s) => s.id),
  }))
  return {
    title: roadmap.title,
    summary: roadmap.summary ?? '',
    audience: roadmap.audience ?? '',
    durationLabel: roadmap.durationLabel ?? '',
    level: roadmap.level,
    categoryId: roadmap.category?.id ?? '',
    steps: steps.length > 0 ? steps : [emptyStep()],
    exercise: roadmap.exercise
      ? {
          kind: roadmap.exercise.kind,
          title: roadmap.exercise.title,
          steps: roadmap.exercise.instructions,
          colors: roadmap.exercise.colors,
          minItems: roadmap.exercise.minItems || 3,
        }
      : emptyExercise(),
  }
}

function exerciseToInput(exercise: ExerciseForm): ExerciseInput | undefined {
  if (!exercise.title.trim() && !exercise.steps.trim()) return undefined
  return {
    kind: exercise.kind,
    title: exercise.title.trim(),
    instructions: exercise.steps.split('\n').map((line) => line.trim()).filter(Boolean).join('\n'),
    colors: exercise.colors,
    minItems: exercise.kind === 'LINE' ? exercise.minItems : 0,
  }
}

function formToRequest(form: RoadmapForm): KnowledgeRoadmapRequest {
  return {
    title: form.title.trim(),
    summary: form.summary.trim() || undefined,
    audience: form.audience.trim() || undefined,
    durationLabel: form.durationLabel.trim() || undefined,
    level: form.level,
    categoryId: form.categoryId || undefined,
    exercise: exerciseToInput(form.exercise),
    steps: form.steps.map((step) => ({
      title: step.title.trim(),
      description: step.description.trim() || undefined,
      sheetIds: step.sheetIds,
    })),
  }
}

function Field({ label, className = '', children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <label className={`space-y-1.5 ${className}`}>
      <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-foreground/50">{label}</span>
      {children}
    </label>
  )
}

function Select({ value, onChange, children }: { value: string; onChange: (value: string) => void; children: ReactNode }) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${FIELD} appearance-none cursor-pointer pr-10 [&>option]:bg-background [&>option]:text-foreground`}
      >
        {children}
      </select>
      <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-foreground/40" />
    </div>
  )
}

export default function RoadmapManager({ mySheets }: { mySheets: KnowledgeSheet[] }) {
  const { roadmaps, isLoading, isError, refetch } = useMyRoadmaps()
  const { sheets: publishedSheets } = usePublishedSheetsCatalog()
  const { categories } = useCategories()
  const saveRoadmap = useSaveRoadmap()
  const withdrawRoadmap = useRoadmapAction('withdraw')
  const archiveRoadmap = useRoadmapAction('archive')
  const restoreRoadmap = useRoadmapAction('restore')
  const deleteRoadmap = useRoadmapAction('remove')

  const [editing, setEditing] = useState<KnowledgeRoadmap | null>(null)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [form, setForm] = useState<RoadmapForm>(emptyForm())
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<KnowledgeRoadmap | null>(null)

  /** Toutes les fiches rattachables : fiches publiees de la plateforme + mes propres fiches. */
  const selectableSheets = useMemo(() => {
    const byId = new Map<string, KnowledgeSheet>()
    for (const s of publishedSheets) byId.set(s.id, s)
    for (const s of mySheets) byId.set(s.id, s)
    return Array.from(byId.values()).sort((a, b) => a.title.localeCompare(b.title))
  }, [publishedSheets, mySheets])

  function openCreate() {
    setEditing(null)
    setForm(emptyForm())
    setError('')
    setIsFormOpen(true)
  }

  async function openEdit(roadmap: KnowledgeRoadmap) {
    setError('')
    setNotice('')
    try {
      const detail = await artistRoadmapApi.getMine(roadmap.id)
      setEditing(detail)
      setForm(roadmapToForm(detail))
      setIsFormOpen(true)
    } catch (err) {
      setNotice(apiErrorMessage(err))
    }
  }

  function updateStep(index: number, patch: Partial<StepForm>) {
    setForm((current) => ({
      ...current,
      steps: current.steps.map((step, i) => (i === index ? { ...step, ...patch } : step)),
    }))
  }

  function addStep() {
    setForm((current) => ({ ...current, steps: [...current.steps, emptyStep()] }))
  }

  function removeStep(index: number) {
    setForm((current) => ({
      ...current,
      steps: current.steps.length > 1 ? current.steps.filter((_, i) => i !== index) : current.steps,
    }))
  }

  function moveStep(index: number, delta: -1 | 1) {
    setForm((current) => {
      const target = index + delta
      if (target < 0 || target >= current.steps.length) return current
      const next = [...current.steps]
      const [moved] = next.splice(index, 1)
      next.splice(target, 0, moved)
      return { ...current, steps: next }
    })
  }

  function addSheetToStep(stepIndex: number, sheetId: string) {
    if (!sheetId) return
    setForm((current) => ({
      ...current,
      steps: current.steps.map((step, i) =>
        i === stepIndex && !step.sheetIds.includes(sheetId)
          ? { ...step, sheetIds: [...step.sheetIds, sheetId] }
          : step
      ),
    }))
  }

  function removeSheetFromStep(stepIndex: number, sheetId: string) {
    setForm((current) => ({
      ...current,
      steps: current.steps.map((step, i) =>
        i === stepIndex ? { ...step, sheetIds: step.sheetIds.filter((id) => id !== sheetId) } : step
      ),
    }))
  }

  function toggleExerciseColor(name: string) {
    setForm((current) => {
      const colors = current.exercise.colors
      return {
        ...current,
        exercise: {
          ...current.exercise,
          colors: colors.includes(name) ? colors.filter((c) => c !== name) : [...colors, name],
        },
      }
    })
  }

  async function save(submit: boolean) {
    setError('')
    if (!form.title.trim()) {
      setError('Le titre de la roadmap est obligatoire.')
      return
    }
    if (form.steps.length === 0 || form.steps.some((step) => !step.title.trim())) {
      setError('Chaque étape doit avoir un titre.')
      return
    }
    if (submit && form.steps.every((step) => step.sheetIds.length === 0)) {
      setError('Associez au moins une fiche publiée à une étape avant de publier la roadmap.')
      return
    }

    try {
      await saveRoadmap.mutateAsync({ id: editing?.id, body: formToRequest(form), submit })
      setIsFormOpen(false)
      setEditing(null)
      setNotice(submit ? 'Roadmap publiée.' : 'Brouillon de roadmap enregistré.')
    } catch (err) {
      setError(submit
        ? `${apiErrorMessage(err)} (le brouillon a été enregistré, vous pouvez le corriger puis le republier.)`
        : apiErrorMessage(err))
    }
  }

  async function runAction(action: typeof withdrawRoadmap, roadmap: KnowledgeRoadmap, done: string) {
    setNotice('')
    try {
      await action.mutateAsync(roadmap.id)
      setNotice(done)
    } catch (err) {
      setNotice(apiErrorMessage(err))
    }
  }

  if (isLoading) return <p className="text-sm text-foreground/50">Chargement de vos roadmaps…</p>
  if (isError) {
    return (
      <div className="rounded-2xl border border-dashed border-foreground/15 py-14 text-center text-sm text-foreground/60 space-y-3">
        <p>Impossible de charger vos roadmaps.</p>
        <button onClick={() => refetch()} className="px-4 py-2 rounded-full text-xs font-bold border border-foreground/10">
          Réessayer
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-semibold">Mes roadmaps (parcours)</h2>
          <p className="text-sm text-foreground/55 mt-1">
            Assemblez des fiches publiées en étapes ordonnées pour guider les apprenants.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-foreground text-background text-xs font-bold hover:bg-accent hover:text-white transition-colors"
        >
          <Plus size={16} /> Nouvelle roadmap
        </button>
      </div>

      {notice && <p className="rounded-lg bg-foreground/5 px-4 py-3 text-sm">{notice}</p>}

      {roadmaps.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-foreground/15 py-14 text-center text-sm text-foreground/50">
          Vous n&apos;avez encore créé aucune roadmap.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {roadmaps.map((roadmap) => (
            <article key={roadmap.id} className="rounded-2xl border border-foreground/10 bg-foreground/[0.02] p-5 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[10px] uppercase tracking-widest text-accent font-bold">
                    {roadmap.category?.name || 'Parcours'} · {roadmap.stepCount} étape{roadmap.stepCount > 1 ? 's' : ''} · {roadmap.sheetCount} fiche{roadmap.sheetCount > 1 ? 's' : ''}
                  </p>
                  <h3 className="font-serif text-xl font-semibold mt-1">{roadmap.title}</h3>
                </div>
                <span className={`shrink-0 text-[10px] px-2 py-1 rounded-full border ${STATUS_STYLES[roadmap.status]}`}>
                  {STATUS_LABELS[roadmap.status]}
                </span>
              </div>
              {roadmap.summary && <p className="text-sm text-foreground/60 line-clamp-3">{roadmap.summary}</p>}
              <div className="flex flex-wrap justify-end gap-2 border-t border-foreground/5 pt-4">
                {roadmap.status === 'REVIEW' && (
                  <button onClick={() => runAction(withdrawRoadmap, roadmap, 'Roadmap retirée (brouillon).')} className={ACTION_BUTTON}>
                    <Undo2 size={14} /> Retirer
                  </button>
                )}
                {roadmap.status === 'PUBLISHED' && (
                  <button onClick={() => runAction(archiveRoadmap, roadmap, 'Roadmap archivée.')} className={ACTION_BUTTON}>
                    <Archive size={14} /> Archiver
                  </button>
                )}
                {roadmap.status === 'ARCHIVED' && (
                  <button onClick={() => runAction(restoreRoadmap, roadmap, 'Roadmap republiée.')} className={ACTION_BUTTON}>
                    <RotateCcw size={14} /> Republier
                  </button>
                )}
                <button onClick={() => openEdit(roadmap)} className={ACTION_BUTTON}>
                  <Edit3 size={14} /> Modifier
                </button>
                <button
                  onClick={() => setDeleteTarget(roadmap)}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-red-500/20 text-red-500 text-xs hover:bg-red-500/10"
                >
                  <Trash2 size={14} /> Supprimer
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {isFormOpen && (
        <div className="fixed inset-0 z-[260] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsFormOpen(false)} />
          <div className="relative bg-background w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border border-foreground/10 shadow-2xl p-6 md:p-8">
            <h2 className="font-serif text-2xl font-semibold mb-6">
              {editing ? 'Modifier la roadmap' : 'Créer une roadmap'}
            </h2>
            {editing?.status === 'PUBLISHED' && (
              <p className="mb-4 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 px-4 py-3 text-sm">
                Une roadmap publiée qui est modifiée repasse en brouillon : republiez-la après vos changements.
              </p>
            )}
            {editing?.status === 'REJECTED' && editing.rejectionReason && (
              <p className="mb-4 rounded-lg bg-red-500/10 text-red-500 px-4 py-3 text-sm">
                Motif du rejet : {editing.rejectionReason}
              </p>
            )}
            {error && <p className="mb-4 rounded-lg bg-red-500/10 text-red-500 px-4 py-3 text-sm">{error}</p>}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field label="Titre *" className="md:col-span-2">
                <input
                  value={form.title}
                  onChange={(e) => setForm((c) => ({ ...c, title: e.target.value }))}
                  placeholder="Ex. : Maîtriser la peinture à l'huile en 4 étapes"
                  className={FIELD}
                />
              </Field>
              <Field label="Public visé">
                <input
                  value={form.audience}
                  onChange={(e) => setForm((c) => ({ ...c, audience: e.target.value }))}
                  placeholder="Ex. : Débutants curieux"
                  className={FIELD}
                />
              </Field>
              <Field label="Durée estimée">
                <input
                  value={form.durationLabel}
                  onChange={(e) => setForm((c) => ({ ...c, durationLabel: e.target.value }))}
                  placeholder="Ex. : 3 semaines"
                  className={FIELD}
                />
              </Field>
              <Field label="Niveau *">
                <Select value={form.level} onChange={(v) => setForm((c) => ({ ...c, level: v as KnowledgeLevel }))}>
                  {LEVELS.map((l) => (
                    <option key={l.value} value={l.value}>{l.label}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Catégorie (optionnel)">
                <Select value={form.categoryId} onChange={(v) => setForm((c) => ({ ...c, categoryId: v }))}>
                  <option value="">Aucune</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>{cat.isRoot ? cat.name : `— ${cat.name}`}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Présentation" className="md:col-span-2">
                <textarea
                  rows={3}
                  value={form.summary}
                  onChange={(e) => setForm((c) => ({ ...c, summary: e.target.value }))}
                  className={`${FIELD} resize-y`}
                />
              </Field>

              {/* Étapes ordonnées */}
              <div className="md:col-span-2 space-y-4 rounded-2xl border border-foreground/10 p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-widest text-accent">
                    Étapes du parcours ({form.steps.length})
                  </span>
                  <button
                    type="button"
                    onClick={addStep}
                    className="flex items-center gap-1 rounded-full border border-foreground/15 px-3 py-1.5 text-xs font-bold hover:border-accent hover:text-accent"
                  >
                    <Plus size={14} /> Ajouter une étape
                  </button>
                </div>

                {form.steps.map((step, index) => (
                  <div key={index} className="rounded-xl border border-foreground/10 bg-foreground/[0.02] p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-accent">Étape {index + 1}</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={index === 0}
                          onClick={() => moveStep(index, -1)}
                          className="p-1.5 rounded border border-foreground/10 disabled:opacity-30"
                          title="Monter"
                        >
                          <ArrowUp size={12} />
                        </button>
                        <button
                          type="button"
                          disabled={index === form.steps.length - 1}
                          onClick={() => moveStep(index, 1)}
                          className="p-1.5 rounded border border-foreground/10 disabled:opacity-30"
                          title="Descendre"
                        >
                          <ArrowDown size={12} />
                        </button>
                        {form.steps.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeStep(index)}
                            className="p-1.5 rounded border border-red-500/20 text-red-500"
                            title="Supprimer l'étape"
                          >
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                    </div>

                    <input
                      value={step.title}
                      onChange={(e) => updateStep(index, { title: e.target.value })}
                      placeholder="Titre de l'étape *"
                      className={FIELD}
                    />
                    <textarea
                      rows={2}
                      value={step.description}
                      onChange={(e) => updateStep(index, { description: e.target.value })}
                      placeholder="Description de l'étape (optionnel)"
                      className={`${FIELD} resize-y`}
                    />

                    <div className="space-y-2">
                      <Select value="" onChange={(sheetId) => addSheetToStep(index, sheetId)}>
                        <option value="">+ Associer une fiche à cette étape…</option>
                        {selectableSheets
                          .filter((s) => !step.sheetIds.includes(s.id))
                          .map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.title}{s.status !== 'PUBLISHED' ? ` (${STATUS_LABELS[s.status]})` : ''}
                            </option>
                          ))}
                      </Select>

                      {step.sheetIds.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {step.sheetIds.map((sheetId) => {
                            const sheet = selectableSheets.find((s) => s.id === sheetId)
                            return (
                              <span
                                key={sheetId}
                                className="inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-xs font-medium"
                              >
                                {sheet?.title ?? sheetId}
                                <button
                                  type="button"
                                  onClick={() => removeSheetFromStep(index, sheetId)}
                                  className="hover:text-red-500"
                                  aria-label="Retirer la fiche"
                                >
                                  <X size={12} />
                                </button>
                              </span>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Exercice final facultatif */}
              <fieldset className="md:col-span-2 space-y-4 rounded-2xl border border-accent/30 bg-accent/5 p-5">
                <legend className="px-2 text-xs font-bold uppercase tracking-widest text-accent">
                  Exercice final (facultatif)
                </legend>
                <p className="text-xs text-foreground/60">
                  Laissez vide pour qu&apos;un exercice final soit composé automatiquement à partir des fiches du parcours.
                </p>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <Field label="Type d'exercice">
                    <Select
                      value={form.exercise.kind}
                      onChange={(v) => setForm((c) => ({ ...c, exercise: { ...c.exercise, kind: v as ExerciseKind } }))}
                    >
                      <option value="DRAWING">Dessin</option>
                      <option value="LINE">Traits</option>
                      <option value="MIX">Mélange de couleurs</option>
                    </Select>
                  </Field>
                  <Field label="Titre de l'exercice">
                    <input
                      maxLength={80}
                      value={form.exercise.title}
                      onChange={(e) => setForm((c) => ({ ...c, exercise: { ...c.exercise, title: e.target.value } }))}
                      className={FIELD}
                    />
                  </Field>
                  <Field label="Étapes (une par ligne, 4 max)" className="md:col-span-2">
                    <textarea
                      rows={3}
                      value={form.exercise.steps}
                      onChange={(e) => setForm((c) => ({ ...c, exercise: { ...c.exercise, steps: e.target.value } }))}
                      className={`${FIELD} resize-y`}
                    />
                  </Field>
                  <div className="md:col-span-2 flex flex-wrap gap-2">
                    {BASE_PIGMENTS.map((pigment) => {
                      const on = form.exercise.colors.includes(pigment.name)
                      return (
                        <button
                          key={pigment.name}
                          type="button"
                          aria-pressed={on}
                          onClick={() => toggleExerciseColor(pigment.name)}
                          className={`flex items-center gap-1.5 rounded-full border py-1 pl-1 pr-3 text-xs ${
                            on ? 'border-accent bg-background font-bold' : 'border-foreground/15 opacity-70'
                          }`}
                        >
                          <span className="h-5 w-5 rounded-full border border-black/25" style={{ backgroundColor: pigment.color }} />
                          {pigment.name}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </fieldset>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="px-4 py-2.5 rounded-full text-xs font-bold border border-foreground/10"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={saveRoadmap.isPending}
                onClick={() => save(false)}
                className="px-4 py-2.5 rounded-full text-xs font-bold border border-foreground/10 disabled:opacity-40"
              >
                Brouillon
              </button>
              <button
                type="button"
                disabled={saveRoadmap.isPending}
                onClick={() => save(true)}
                className="px-5 py-2.5 rounded-full text-xs font-bold bg-accent text-white disabled:opacity-40"
              >
                {saveRoadmap.isPending ? 'Envoi…' : 'Publier'}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) void runAction(deleteRoadmap, deleteTarget, 'Roadmap supprimée.')
          setDeleteTarget(null)
        }}
        title="Supprimer la roadmap"
        message={`Voulez-vous vraiment supprimer la roadmap « ${deleteTarget?.title ?? ''} » ?`}
        confirmLabel="Supprimer"
      />
    </div>
  )
}
