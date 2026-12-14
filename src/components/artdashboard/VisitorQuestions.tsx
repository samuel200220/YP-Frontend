'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { apiErrorMessage, useAnswerQuestion, usePendingQuestions } from '@/lib/atelier/artistHooks'
import type { QuestionAnswer } from '@/lib/atelier/api/artistApi'
import type { KnowledgeSheet } from '@/lib/atelier/api/types'

type Props = {
  sheets: KnowledgeSheet[]
  /** Ouvre le formulaire de fiche pre-rempli avec la question posee. */
  onCreateSheet: (question: string) => void
}

export default function VisitorQuestions({ sheets, onCreateSheet }: Props) {
  const t = useTranslations('FicheManager.questions')
  const { questions, isLoading, isError } = usePendingQuestions()
  const answer = useAnswerQuestion()
  const [choice, setChoice] = useState<Record<string, string>>({})
  const [texts, setTexts] = useState<Record<string, string>>({})
  const [message, setMessage] = useState('')
  const usable = sheets.filter((sheet) => sheet.status !== 'ARCHIVED')

  async function send(id: string, reply: QuestionAnswer) {
    setMessage('')
    try {
      await answer.mutateAsync({ id, answer: reply })
      setMessage(t('answered'))
    } catch (error) {
      setMessage(apiErrorMessage(error))
    }
  }

  if (isLoading) return null

  return (
    <section className="mt-10 space-y-3">
      <h3 className="font-serif text-lg font-bold">
        {t('title')} {questions.length > 0 && <span className="text-accent">({questions.length})</span>}
      </h3>
      <p className="text-xs text-foreground/50">{t('hint')}</p>
      {message && <p role="status" className="text-sm text-accent">{message}</p>}
      {isError && <p className="text-sm text-rose-600">{t('loadError')}</p>}
      {!isError && questions.length === 0 && <p className="text-sm text-foreground/50">{t('empty')}</p>}

      {questions.map((question) => (
        <article key={question.id} className="rounded-2xl border border-foreground/10 p-4 space-y-3">
          <div>
            <p className="text-sm font-semibold">{question.text}</p>
            <p className="text-xs text-foreground/40">{question.authorName}</p>
          </div>
          <div className="space-y-2">
            <textarea
              rows={3}
              maxLength={2000}
              aria-label={t('write')}
              placeholder={t('write')}
              value={texts[question.id] ?? ''}
              onChange={(event) => setTexts((current) => ({ ...current, [question.id]: event.target.value }))}
              className="w-full resize-y rounded-xl border border-foreground/15 bg-background px-4 py-3 text-sm outline-none focus:border-accent"
            />
            <button
              type="button"
              disabled={!texts[question.id]?.trim() || answer.isPending}
              onClick={() => void send(question.id, { answerText: texts[question.id].trim() })}
              className="rounded-full bg-foreground px-5 py-2 text-xs font-bold text-background disabled:opacity-40"
            >
              {t('sendText')}
            </button>
          </div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-foreground/40">{t('orSheet')}</p>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={choice[question.id] ?? ''}
              onChange={(event) => setChoice((current) => ({ ...current, [question.id]: event.target.value }))}
              className="min-w-0 flex-1 rounded-full border border-foreground/15 bg-background px-4 py-2 text-xs"
            >
              <option value="">{t('choose')}</option>
              {usable.map((sheet) => (
                <option key={sheet.id} value={sheet.id}>{sheet.title}</option>
              ))}
            </select>
            <button
              type="button"
              disabled={!choice[question.id] || answer.isPending}
              onClick={() => void send(question.id, { sheetId: choice[question.id] })}
              className="rounded-full bg-foreground px-5 py-2 text-xs font-bold text-background disabled:opacity-40"
            >
              {t('answer')}
            </button>
            <button
              type="button"
              onClick={() => onCreateSheet(question.text)}
              className="rounded-full border border-foreground/15 px-4 py-2 text-xs font-bold hover:border-accent"
            >
              {t('create')}
            </button>
          </div>
        </article>
      ))}
    </section>
  )
}
