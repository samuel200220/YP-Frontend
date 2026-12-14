'use client'

import VisitorQuestions from './VisitorQuestions'
import { useState, type ReactNode } from 'react'
import { useTranslations } from 'next-intl'
import { Archive, ChevronDown, Edit3, Plus, RotateCcw, Trash2, Undo2 } from 'lucide-react'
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

const LEVELS: Exclude<KnowledgeLevel, 'ALL_LEVELS'>[] = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED']

const STATUS_STYLES: Record<KnowledgeContentStatus, string> = {
  DRAFT: 'border-foreground/10 text-foreground/60',
  REVIEW: 'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400',
  PUBLISHED: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  REJECTED: 'border-red-500/30 bg-red-500/10 text-red-500',
  ARCHIVED: 'border-foreground/10 text-foreground/40',
}

/** Style commun des champs du formulaire (clair et sombre). */
const FIELD =
  'w-full rounded-lg border border-foreground/10 bg-foreground/[0.03] px-3 py-2.5 text-sm text-foreground ' +
  'placeholder:text-foreground/30 outline-none transition-colors focus:border-accent focus:ring-2 focus:ring-accent/20'

const ACTION_BUTTON =
  'flex items-center gap-1.5 px-3 py-2 rounded-lg border border-foreground/10 text-xs hover:border-accent hover:text-accent'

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

function Field({ label, className = '', children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <label className={`space-y-1.5 ${className}`}>
      <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-foreground/50">{label}</span>
      {children}
    </label>
  )
}

/** Liste deroulante native stylee : fleche personnalisee, options lisibles en mode sombre. */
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

export default function FicheManager() {
  const t = useTranslations('FicheManager')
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

  function openCreate(question = '') {
    setEditing(null)
    setForm({ ...emptyForm(defaultCategoryId), question })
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
      setError(t('form.requiredTitleQuestion'))
      return
    }
    if (!form.categoryId) {
      setError(t('form.requiredCategory'))
      return
    }
    // Regle du backend : au moins un tag pour soumettre (message traduit cote client).
    if (submit && !form.tags.split(',').some((tag) => tag.trim())) {
      setError(t('form.requiredTag'))
      return
    }
    try {
      await saveSheet.mutateAsync({ id: editing?.id, body: formToRequest(form), submit })
      setIsFormOpen(false)
      setEditing(null)
      setError('')
      setNotice(submit ? t('notices.submitted') : t('notices.draftSaved'))
    } catch (err) {
      setError(submit ? t('form.submitFailed', { error: apiErrorMessage(err) }) : apiErrorMessage(err))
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
    return <p className="text-sm text-foreground/50">{t('loading')}</p>
  }

  if (isError) {
    return (
      <div className="rounded-2xl border border-dashed border-foreground/15 py-14 text-center text-sm text-foreground/60 space-y-3">
        <p>{t('loadError')}</p>
        <button onClick={() => refetch()} className="px-4 py-2 rounded-full text-xs font-bold border border-foreground/10">{t('retry')}</button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-semibold">{t('title')}</h2>
          <p className="text-sm text-foreground/55 mt-1">{t('subtitle')}</p>
        </div>
        <button onClick={() => openCreate()} className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-foreground text-background text-xs font-bold hover:bg-accent hover:text-white transition-colors">
          <Plus size={16} /> {t('newSheet')}
        </button>
      </div>

      {notice && <p className="rounded-lg bg-foreground/5 px-4 py-3 text-sm">{notice}</p>}

      {sheets.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-foreground/15 py-14 text-center text-sm text-foreground/50">
          {t('empty')}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {sheets.map((fiche) => (
            <article key={fiche.id} className="rounded-2xl border border-foreground/10 bg-foreground/[0.02] p-5 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[10px] uppercase tracking-widest text-accent font-bold">{fiche.category?.name}</p>
                  <h3 className="font-serif text-xl font-semibold mt-1">{fiche.title}</h3>
                </div>
                <span className={`shrink-0 text-[10px] px-2 py-1 rounded-full border ${STATUS_STYLES[fiche.status]}`}>
                  {t(`status.${fiche.status}`)}
                </span>
              </div>
              <p className="text-sm text-foreground/60 line-clamp-3">{fiche.summary}</p>
              {fiche.status === 'REVIEW' && <p className="text-xs text-foreground/45 italic">{t('reviewHint')}</p>}
              <div className="flex flex-wrap justify-end gap-2 border-t border-foreground/5 pt-4">
                {fiche.status === 'REVIEW' && (
                  <button onClick={() => runAction(withdrawSheet, fiche, t('notices.withdrawn'))} className={ACTION_BUTTON}>
                    <Undo2 size={14} /> {t('actions.withdraw')}
                  </button>
                )}
                {fiche.status === 'PUBLISHED' && (
                  <button onClick={() => runAction(archiveSheet, fiche, t('notices.archived'))} className={ACTION_BUTTON}>
                    <Archive size={14} /> {t('actions.archive')}
                  </button>
                )}
                {fiche.status === 'ARCHIVED' && (
                  <button onClick={() => runAction(restoreSheet, fiche, t('notices.restored'))} className={ACTION_BUTTON}>
                    <RotateCcw size={14} /> {t('actions.restore')}
                  </button>
                )}
                <button onClick={() => openEdit(fiche)} className={ACTION_BUTTON}>
                  <Edit3 size={14} /> {t('actions.edit')}
                </button>
                <button onClick={() => setDeleteTarget(fiche)} className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-red-500/20 text-red-500 text-xs hover:bg-red-500/10">
                  <Trash2 size={14} /> {t('actions.delete')}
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
            <h2 className="font-serif text-2xl font-semibold mb-6">{editing ? t('form.editTitle') : t('form.createTitle')}</h2>
            {editing?.status === 'PUBLISHED' && (
              <p className="mb-4 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 px-4 py-3 text-sm">{t('form.publishedWarning')}</p>
            )}
            {editing?.status === 'REJECTED' && editing.rejectionReason && (
              <p className="mb-4 rounded-lg bg-red-500/10 text-red-500 px-4 py-3 text-sm">{t('form.rejectionReason', { reason: editing.rejectionReason })}</p>
            )}

            {error && <p className="mb-4 rounded-lg bg-red-500/10 text-red-500 px-4 py-3 text-sm">{error}</p>}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field label={t('form.fieldTitle')} className="md:col-span-2">
                <input value={form.title} onChange={(e) => setField('title', e.target.value)} className={FIELD} />
              </Field>
              <Field label={t('form.fieldQuestion')} className="md:col-span-2">
                <input value={form.question} onChange={(e) => setField('question', e.target.value)} className={FIELD} />
              </Field>
              <Field label={t('form.fieldCategory')}>
                <Select value={form.categoryId} onChange={(value) => setField('categoryId', value)}>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>{category.isRoot ? category.name : `— ${category.name}`}</option>
                  ))}
                </Select>
              </Field>
              <Field label={t('form.fieldTool')}>
                <input value={form.tool} onChange={(e) => setField('tool', e.target.value)} className={FIELD} />
              </Field>
              <Field label={t('form.fieldLevel')}>
                <Select value={form.level} onChange={(value) => setField('level', value)}>
                  {LEVELS.map((level) => <option key={level} value={level}>{t(`level.${level}`)}</option>)}
                </Select>
              </Field>
              <Field label={t('form.fieldDuration')}>
                <input value={form.duration} onChange={(e) => setField('duration', e.target.value)} className={FIELD} />
              </Field>
              <Field label={t('form.fieldSummary')} className="md:col-span-2">
                <textarea rows={3} value={form.summary} onChange={(e) => setField('summary', e.target.value)} className={`${FIELD} resize-y`} />
              </Field>
              <Field label={t('form.fieldSectionTitle')}>
                <input value={form.sectionTitle} onChange={(e) => setField('sectionTitle', e.target.value)} className={FIELD} />
              </Field>
              <Field label={t('form.fieldTags')}>
                <input value={form.tags} onChange={(e) => setField('tags', e.target.value)} className={FIELD} />
              </Field>
              <Field label={t('form.fieldContent')} className="md:col-span-2">
                <textarea rows={8} value={form.sectionBody} onChange={(e) => setField('sectionBody', e.target.value)} className={`${FIELD} resize-y`} />
              </Field>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setIsFormOpen(false)} className="px-4 py-2.5 rounded-full text-xs font-bold border border-foreground/10">{t('form.cancel')}</button>
              <button disabled={saveSheet.isPending} onClick={() => save(false)} className="px-4 py-2.5 rounded-full text-xs font-bold border border-foreground/10 disabled:opacity-60">{t('form.draft')}</button>
              <button disabled={saveSheet.isPending} onClick={() => save(true)} className="px-5 py-2.5 rounded-full text-xs font-bold bg-accent text-white disabled:opacity-60">{saveSheet.isPending ? t('form.sending') : t('form.submit')}</button>
            </div>
          </div>
        </div>
      )}

      <VisitorQuestions sheets={sheets} onCreateSheet={openCreate} />

      <ConfirmModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) void runAction(deleteSheet, deleteTarget, t('notices.deleted'))
          setDeleteTarget(null)
        }}
        title={t('deleteModal.title')}
        message={t('deleteModal.message', { title: deleteTarget?.title ?? '' })}
        confirmLabel={t('deleteModal.confirm')}
      />
    </div>
  )
}
