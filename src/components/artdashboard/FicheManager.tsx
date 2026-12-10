'use client'

import { useState } from 'react'
import { Archive, Edit3, Plus, RotateCcw, Trash2, Undo2 } from 'lucide-react'
import ConfirmModal from '@/components/ui/ConfirmModal'
import { artistKnowledgeApi } from '@/lib/atelier/api/artistApi'
import type { KnowledgeContentStatus, KnowledgeLevel, KnowledgeSheet } from '@/lib/atelier/api/types'
import { apiErrorMessage, useMySheets, useSaveSheet, useSheetAction } from '@/lib/atelier/artistHooks'
import { useCategories } from '@/lib/atelier/hooks'

type FicheForm = {
  title: string
  question: string
  categoryId: string
  tool: string
  level: KnowledgeLevel
  duration: string
  summary: string
  sectionTitle: string
  sectionBody: string
  tags: string
}

const LEVEL_OPTIONS: { value: KnowledgeLevel; label: string }[] = [
  { value: 'BEGINNER', label: 'Débutant' },
  { value: 'INTERMEDIATE', label: 'Intermédiaire' },
  { value: 'ADVANCED', label: 'Avancé' },
]

const STATUS_LABELS: Record<KnowledgeContentStatus, string> = {
  DRAFT: 'Brouillon',
  REVIEW: 'En révision',
  PUBLISHED: 'Publié',
  REJECTED: 'Rejeté',
  ARCHIVED: 'Archivé',
}

const emptyForm = (categoryId: string): FicheForm => ({
  title: '',
  question: '',
  categoryId,
  tool: '',
  level: 'BEGINNER',
  duration: '10 min',
  summary: '',
  sectionTitle: '',
  sectionBody: '',
  tags: '',
})

function sheetToForm(sheet: KnowledgeSheet): FicheForm {
  const section = sheet.sections?.[0]
  return {
    title: sheet.title,
    question: sheet.question,
    categoryId: sheet.category?.id ?? '',
    tool: sheet.tool ?? '',
    level: sheet.level === 'ALL_LEVELS' ? 'BEGINNER' : sheet.level,
    duration: sheet.readingTimeMinutes ? `${sheet.readingTimeMinutes} min` : '',
    summary: sheet.summary ?? '',
    sectionTitle: section?.title ?? '',
    sectionBody: section?.paragraphs.join('\n\n') ?? '',
    tags: (sheet.tags ?? []).map((tag) => tag.name).join(', '),
  }
}

function formToRequest(form: FicheForm) {
  const paragraphs = form.sectionBody.split(/\n+/).map((p) => p.trim()).filter(Boolean)
  const minutes = parseInt(form.duration, 10)
  const sections =
    form.sectionTitle.trim() && paragraphs.length > 0
      ? [{ label: 'Contenu', title: form.sectionTitle.trim(), paragraphs }]
      : form.summary.trim()
        ? [{ label: 'Contenu', title: 'Détails', paragraphs: [form.summary.trim()] }]
        : []

  return {
    title: form.title.trim(),
    question: form.question.trim(),
    summary: form.summary.trim() || undefined,
    tool: form.tool.trim() || undefined,
    readingTimeMinutes: Number.isFinite(minutes) && minutes > 0 ? minutes : undefined,
    level: form.level,
    categoryId: form.categoryId,
    tags: form.tags.split(',').map((tag) => tag.trim()).filter(Boolean),
    sections,
  }
}

export default function FicheManager() {
  const { sheets, isLoading, isError, refetch } = useMySheets()
  const { categories } = useCategories()
  const saveSheet = useSaveSheet()
  const withdrawSheet = useSheetAction('withdraw')
  const archiveSheet = useSheetAction('archive')
  const restoreSheet = useSheetAction('restore')
  const deleteSheet = useSheetAction('remove')

  const [editing, setEditing] = useState<KnowledgeSheet | null>(null)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [form, setForm] = useState<FicheForm>(emptyForm(''))
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<KnowledgeSheet | null>(null)

  const defaultCategoryId = categories.find((category) => category.slug === 'technique')?.id ?? categories[0]?.id ?? ''

  function openCreate() {
    setEditing(null)
    setForm(emptyForm(defaultCategoryId))
    setError('')
    setIsFormOpen(true)
  }

  async function openEdit(sheet: KnowledgeSheet) {
    setError('')
    setNotice('')
    try {
      const detail = await artistKnowledgeApi.getMine(sheet.id)
      setEditing(detail)
      setForm(sheetToForm(detail))
      setIsFormOpen(true)
    } catch (err) {
      setNotice(apiErrorMessage(err))
    }
  }

  function setField(field: keyof FicheForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  async function save(submit: boolean) {
    if (!form.title.trim() || !form.question.trim()) {
      setError('Le titre et la question sont obligatoires.')
      return
    }
    if (!form.categoryId) {
      setError('Choisissez une catégorie.')
      return
    }
    try {
      await saveSheet.mutateAsync({ id: editing?.id, body: formToRequest(form), submit })
      setIsFormOpen(false)
      setEditing(null)
      setError('')
      setNotice(submit ? 'Fiche envoyée en révision.' : 'Brouillon enregistré.')
    } catch (err) {
      setError(
        submit
          ? `${apiErrorMessage(err)} (le brouillon a bien été enregistré, vous pouvez le corriger puis le renvoyer.)`
          : apiErrorMessage(err),
      )
    }
  }

  async function runAction(action: typeof withdrawSheet, sheet: KnowledgeSheet, done: string) {
    setNotice('')
    try {
      await action.mutateAsync(sheet.id)
      setNotice(done)
    } catch (err) {
      setNotice(apiErrorMessage(err))
    }
  }

  if (isLoading) {
    return <p className="text-sm text-foreground/50">Chargement des fiches…</p>
  }

  if (isError) {
    return (
      <div className="rounded-2xl border border-dashed border-foreground/15 py-14 text-center text-sm text-foreground/60 space-y-3">
        <p>Impossible de charger vos fiches.</p>
        <button onClick={() => refetch()} className="px-4 py-2 rounded-full text-xs font-bold border border-foreground/10">Réessayer</button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-semibold">Mes fiches de peinture</h2>
          <p className="text-sm text-foreground/55 mt-1">Créez, modifiez et gérez vos contenus techniques.</p>
        </div>
        <button onClick={openCreate} className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-foreground text-background text-xs font-bold hover:bg-accent hover:text-white transition-colors">
          <Plus size={16} /> Nouvelle fiche
        </button>
      </div>

      {notice && <p className="rounded-lg bg-foreground/5 px-4 py-3 text-sm">{notice}</p>}

      {sheets.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-foreground/15 py-14 text-center text-sm text-foreground/50">
          Vous n’avez encore créé aucune fiche.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {sheets.map((fiche) => (
            <article key={fiche.id} className="rounded-2xl border border-foreground/10 bg-card p-5 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[10px] uppercase tracking-widest text-accent font-bold">{fiche.category?.name}</p>
                  <h3 className="font-serif text-xl font-semibold mt-1">{fiche.title}</h3>
                </div>
                <span className="text-[10px] px-2 py-1 rounded-full border border-foreground/10 text-foreground/60">
                  {STATUS_LABELS[fiche.status]}
                </span>
              </div>
              <p className="text-sm text-foreground/60 line-clamp-3">{fiche.summary}</p>
              <div className="flex flex-wrap justify-end gap-2 border-t border-foreground/5 pt-4">
                {fiche.status === 'REVIEW' && (
                  <button onClick={() => runAction(withdrawSheet, fiche, 'Fiche retirée de la modération (brouillon).')} className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-foreground/10 text-xs hover:border-accent hover:text-accent">
                    <Undo2 size={14} /> Retirer
                  </button>
                )}
                {fiche.status === 'PUBLISHED' && (
                  <button onClick={() => runAction(archiveSheet, fiche, 'Fiche archivée.')} className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-foreground/10 text-xs hover:border-accent hover:text-accent">
                    <Archive size={14} /> Archiver
                  </button>
                )}
                {fiche.status === 'ARCHIVED' && (
                  <button onClick={() => runAction(restoreSheet, fiche, 'Fiche republiée.')} className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-foreground/10 text-xs hover:border-accent hover:text-accent">
                    <RotateCcw size={14} /> Republier
                  </button>
                )}
                <button onClick={() => openEdit(fiche)} className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-foreground/10 text-xs hover:border-accent hover:text-accent">
                  <Edit3 size={14} /> Modifier
                </button>
                <button onClick={() => setDeleteTarget(fiche)} className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-red-500/20 text-red-500 text-xs hover:bg-red-500/10">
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
            <h2 className="font-serif text-2xl font-semibold mb-6">{editing ? 'Modifier la fiche' : 'Créer une fiche'}</h2>
            {editing?.status === 'PUBLISHED' && (
              <p className="mb-4 rounded-lg bg-amber-500/10 text-amber-600 px-4 py-3 text-sm">Une fiche publiée qui est modifiée repasse en brouillon et doit être renvoyée en révision.</p>
            )}
            {editing?.status === 'REJECTED' && editing.rejectionReason && (
              <p className="mb-4 rounded-lg bg-red-500/10 text-red-500 px-4 py-3 text-sm">Motif du rejet : {editing.rejectionReason}</p>
            )}

            {error && <p className="mb-4 rounded-lg bg-red-500/10 text-red-500 px-4 py-3 text-sm">{error}</p>}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="space-y-1 md:col-span-2"><span className="text-xs font-bold">Titre</span><input value={form.title} onChange={(e) => setField('title', e.target.value)} className="w-full rounded-lg border border-foreground/10 bg-card px-3 py-2.5 text-sm" /></label>
              <label className="space-y-1 md:col-span-2"><span className="text-xs font-bold">Question</span><input value={form.question} onChange={(e) => setField('question', e.target.value)} className="w-full rounded-lg border border-foreground/10 bg-card px-3 py-2.5 text-sm" /></label>
              <label className="space-y-1"><span className="text-xs font-bold">Catégorie</span><select value={form.categoryId} onChange={(e) => setField('categoryId', e.target.value)} className="w-full rounded-lg border border-foreground/10 bg-card px-3 py-2.5 text-sm">{categories.map((category) => <option key={category.id} value={category.id}>{category.isRoot ? category.name : `— ${category.name}`}</option>)}</select></label>
              <label className="space-y-1"><span className="text-xs font-bold">Médium</span><input value={form.tool} onChange={(e) => setField('tool', e.target.value)} className="w-full rounded-lg border border-foreground/10 bg-card px-3 py-2.5 text-sm" /></label>
              <label className="space-y-1"><span className="text-xs font-bold">Niveau</span><select value={form.level} onChange={(e) => setField('level', e.target.value)} className="w-full rounded-lg border border-foreground/10 bg-card px-3 py-2.5 text-sm">{LEVEL_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
              <label className="space-y-1"><span className="text-xs font-bold">Durée</span><input value={form.duration} onChange={(e) => setField('duration', e.target.value)} className="w-full rounded-lg border border-foreground/10 bg-card px-3 py-2.5 text-sm" /></label>
              <label className="space-y-1 md:col-span-2"><span className="text-xs font-bold">Synthèse</span><textarea rows={3} value={form.summary} onChange={(e) => setField('summary', e.target.value)} className="w-full rounded-lg border border-foreground/10 bg-card px-3 py-2.5 text-sm resize-y" /></label>
              <label className="space-y-1"><span className="text-xs font-bold">Titre de section</span><input value={form.sectionTitle} onChange={(e) => setField('sectionTitle', e.target.value)} className="w-full rounded-lg border border-foreground/10 bg-card px-3 py-2.5 text-sm" /></label>
              <label className="space-y-1"><span className="text-xs font-bold">Mots-clés, séparés par des virgules</span><input value={form.tags} onChange={(e) => setField('tags', e.target.value)} className="w-full rounded-lg border border-foreground/10 bg-card px-3 py-2.5 text-sm" /></label>
              <label className="space-y-1 md:col-span-2"><span className="text-xs font-bold">Contenu</span><textarea rows={8} value={form.sectionBody} onChange={(e) => setField('sectionBody', e.target.value)} className="w-full rounded-lg border border-foreground/10 bg-card px-3 py-2.5 text-sm resize-y" /></label>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setIsFormOpen(false)} className="px-4 py-2.5 rounded-full text-xs font-bold border border-foreground/10">Annuler</button>
              <button disabled={saveSheet.isPending} onClick={() => save(false)} className="px-4 py-2.5 rounded-full text-xs font-bold border border-foreground/10 disabled:opacity-60">Brouillon</button>
              <button disabled={saveSheet.isPending} onClick={() => save(true)} className="px-5 py-2.5 rounded-full text-xs font-bold bg-accent text-white disabled:opacity-60">{saveSheet.isPending ? 'Envoi…' : 'Envoyer en révision'}</button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) void runAction(deleteSheet, deleteTarget, 'Fiche supprimée.')
          setDeleteTarget(null)
        }}
        title="Supprimer la fiche"
        message={`Supprimer définitivement « ${deleteTarget?.title ?? ''} » ?`}
        confirmLabel="Supprimer"
      />
    </div>
  )
}
