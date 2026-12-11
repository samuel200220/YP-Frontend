'use client';

import { useState } from 'react';
import { CheckCircle, ChevronDown, ChevronUp, Loader2, RefreshCw, XCircle } from 'lucide-react';
import { Skeleton } from '@/components/ui/Skeleton';
import type { ModerationTarget } from '@/lib/atelier/api/moderationApi';
import type { KnowledgeContentStatus, KnowledgeLevel, KnowledgeRoadmap, KnowledgeSheet } from '@/lib/atelier/api/types';
import { apiErrorMessage } from '@/lib/atelier/artistHooks';
import { useModerationDecision, useModerationDetail, useModerationQueue } from '@/lib/atelier/moderationHooks';

const LEVEL_LABELS: Record<KnowledgeLevel, string> = {
    BEGINNER: 'Débutant',
    INTERMEDIATE: 'Intermédiaire',
    ADVANCED: 'Avancé',
    ALL_LEVELS: 'Tous niveaux',
};

const STATUS_LABELS: Record<KnowledgeContentStatus, string> = {
    DRAFT: 'Brouillon',
    REVIEW: 'En révision',
    PUBLISHED: 'Publié',
    REJECTED: 'Rejeté',
    ARCHIVED: 'Archivé',
};

type Content = KnowledgeSheet | KnowledgeRoadmap;

function formatDate(value?: string | null) {
    return value ? new Date(value).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
}

/** Contenu complet d'une fiche ou d'une roadmap, charge a l'ouverture. */
function ContentDetail({ target, id }: { target: ModerationTarget; id: string }) {
    const { data, isLoading, isError } = useModerationDetail(target, id);

    if (isLoading) return <Skeleton className="h-24 w-full rounded-xl" />;
    if (isError || !data) return <p className="text-sm text-rose-500">Impossible de charger le détail.</p>;

    if (target === 'sheets') {
        const sheet = data as KnowledgeSheet;
        return (
            <div className="space-y-4 text-sm">
                <p className="font-semibold">{sheet.question}</p>
                {sheet.summary && <p className="text-foreground/70">{sheet.summary}</p>}
                {(sheet.sections ?? []).map((section, index) => (
                    <div key={index} className="space-y-1">
                        <p className="text-[10px] uppercase tracking-widest font-bold text-accent">{section.title}</p>
                        {section.paragraphs.map((paragraph, i) => (
                            <p key={i} className="text-foreground/70 whitespace-pre-line">{paragraph}</p>
                        ))}
                    </div>
                ))}
                {(sheet.tags ?? []).length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                        {sheet.tags!.map((tag) => (
                            <span key={tag.id} className="px-2 py-0.5 rounded-full bg-foreground/5 text-xs">#{tag.name}</span>
                        ))}
                    </div>
                )}
            </div>
        );
    }

    const roadmap = data as KnowledgeRoadmap;
    return (
        <div className="space-y-4 text-sm">
            {roadmap.summary && <p className="text-foreground/70">{roadmap.summary}</p>}
            <ol className="space-y-3">
                {(roadmap.steps ?? []).map((step) => (
                    <li key={step.position} className="space-y-1">
                        <p className="font-semibold">{step.position}. {step.title}</p>
                        <ul className="pl-4 space-y-0.5">
                            {(step.sheets ?? []).map((sheet) => (
                                <li key={sheet.id} className="text-foreground/70">
                                    {sheet.title}{' '}
                                    <span className={sheet.status === 'PUBLISHED' ? 'text-emerald-500' : 'text-amber-500'}>
                                        ({STATUS_LABELS[sheet.status]})
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </li>
                ))}
            </ol>
            <p className="text-xs text-foreground/50">
                Une roadmap ne peut être approuvée que si toutes ses fiches sont publiées.
            </p>
        </div>
    );
}

export default function AdminModerationPage() {
    const { sheets, roadmaps, isLoading, isError, isFetching, refetch } = useModerationQueue();
    const decision = useModerationDecision();

    const [target, setTarget] = useState<ModerationTarget>('sheets');
    const [openId, setOpenId] = useState<string | null>(null);
    const [pendingId, setPendingId] = useState<string | null>(null);
    const [rejecting, setRejecting] = useState<Content | null>(null);
    const [reason, setReason] = useState('');
    const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

    const items: Content[] = target === 'sheets' ? sheets : roadmaps;
    const noun = target === 'sheets' ? 'Fiche' : 'Roadmap';

    async function decide(item: Content, kind: 'approve' | 'reject', rejectReason?: string) {
        setNotice(null);
        setPendingId(item.id);
        try {
            await decision.mutateAsync({ target, id: item.id, decision: kind, reason: rejectReason });
            setNotice({
                type: 'success',
                text: kind === 'approve'
                    ? `${noun} « ${item.title} » publiée.`
                    : `${noun} « ${item.title} » rejetée. L'auteur a été notifié.`,
            });
            if (openId === item.id) setOpenId(null);
        } catch (err) {
            setNotice({ type: 'error', text: apiErrorMessage(err) });
        } finally {
            setPendingId(null);
        }
    }

    function confirmReject() {
        if (!rejecting) return;
        const item = rejecting;
        setRejecting(null);
        void decide(item, 'reject', reason);
        setReason('');
    }

    const tabs: { id: ModerationTarget; label: string; count: number }[] = [
        { id: 'sheets', label: 'Fiches', count: sheets.length },
        { id: 'roadmaps', label: 'Roadmaps', count: roadmaps.length },
    ];

    return (
        <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                <div>
                    <h1 className="font-serif text-3xl font-bold mb-1">Modération de l&apos;atelier</h1>
                    <p className="text-foreground/50 text-sm">
                        Contenus envoyés en révision par les peintres, les plus anciens d&apos;abord.
                    </p>
                </div>
                <button
                    onClick={() => void refetch()}
                    disabled={isFetching}
                    className="inline-flex items-center gap-2 px-4 py-2.5 border border-foreground/20 rounded-full text-xs uppercase tracking-widest font-bold hover:border-accent transition-all"
                >
                    <RefreshCw size={14} className={isFetching ? 'animate-spin' : ''} />
                    Actualiser
                </button>
            </div>

            <div className="flex gap-2 mb-6">
                {tabs.map((tab) => (
                    <button
                        key={tab.id}
                        onClick={() => { setTarget(tab.id); setOpenId(null); }}
                        className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${
                            target === tab.id ? 'bg-accent text-white' : 'border border-foreground/10 text-foreground/60 hover:text-foreground'
                        }`}
                    >
                        {tab.label}
                        <span className={`px-1.5 rounded-full text-xs ${target === tab.id ? 'bg-white/20' : 'bg-foreground/10'}`}>
                            {tab.count}
                        </span>
                    </button>
                ))}
            </div>

            {notice && (
                <div className={`mb-6 p-4 rounded-xl text-sm border ${
                    notice.type === 'success'
                        ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                        : 'bg-rose-500/10 border-rose-500/20 text-rose-600'
                }`}>
                    {notice.text}
                </div>
            )}

            {isError && (
                <div className="mb-6 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 text-sm">
                    Impossible de charger la file de modération.
                </div>
            )}

            {isLoading ? (
                <div className="space-y-3">
                    {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 w-full rounded-2xl" />)}
                </div>
            ) : items.length === 0 ? (
                <p className="p-10 rounded-2xl border border-dashed border-foreground/15 text-center text-foreground/50 italic">
                    Aucun contenu en attente de modération.
                </p>
            ) : (
                <div className="space-y-4">
                    {items.map((item) => {
                        const isOpen = openId === item.id;
                        const isPending = pendingId === item.id;
                        return (
                            <article key={item.id} className="rounded-2xl border border-foreground/10 bg-foreground/[0.02] p-5">
                                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                                    <div className="min-w-0">
                                        <p className="text-[10px] uppercase tracking-widest text-accent font-bold">
                                            {item.category?.name ?? '—'} · {LEVEL_LABELS[item.level]}
                                        </p>
                                        <h2 className="font-serif text-xl font-semibold mt-1">{item.title}</h2>
                                        <p className="text-xs text-foreground/50 mt-1">
                                            Par {item.author?.name ?? 'auteur inconnu'} · envoyé le {formatDate(item.submittedAt ?? item.updatedAt)}
                                        </p>
                                    </div>
                                    <div className="flex flex-wrap gap-2 shrink-0">
                                        <button
                                            onClick={() => setOpenId(isOpen ? null : item.id)}
                                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-foreground/10 text-xs hover:border-accent hover:text-accent"
                                        >
                                            {isOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                                            {isOpen ? 'Masquer' : 'Examiner'}
                                        </button>
                                        <button
                                            disabled={isPending}
                                            onClick={() => { setReason(''); setRejecting(item); }}
                                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-rose-500/20 text-rose-500 text-xs font-bold hover:bg-rose-500/10 disabled:opacity-50"
                                        >
                                            <XCircle size={14} /> Rejeter
                                        </button>
                                        <button
                                            disabled={isPending}
                                            onClick={() => void decide(item, 'approve')}
                                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-accent text-white text-xs font-bold hover:bg-accent/90 disabled:opacity-50"
                                        >
                                            {isPending ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle size={14} />}
                                            Approuver
                                        </button>
                                    </div>
                                </div>
                                {isOpen && (
                                    <div className="mt-5 pt-5 border-t border-foreground/5">
                                        <ContentDetail target={target} id={item.id} />
                                    </div>
                                )}
                            </article>
                        );
                    })}
                </div>
            )}

            {rejecting && (
                <div className="fixed inset-0 z-[260] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setRejecting(null)} />
                    <div className="relative bg-background w-full max-w-lg rounded-2xl border border-foreground/10 shadow-2xl p-6 space-y-4">
                        <h2 className="font-serif text-2xl font-semibold">Rejeter « {rejecting.title} »</h2>
                        <p className="text-sm text-foreground/60">
                            Le motif est facultatif ; il est affiché au peintre pour qu&apos;il corrige son contenu.
                        </p>
                        <textarea
                            rows={4}
                            maxLength={2000}
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            placeholder="Ex. : la section Contenu est incomplète, ajoutez les étapes de préparation."
                            className="w-full rounded-lg border border-foreground/10 bg-foreground/[0.03] px-3 py-2.5 text-sm outline-none focus:border-accent resize-y"
                        />
                        <div className="flex justify-end gap-3">
                            <button onClick={() => setRejecting(null)} className="px-4 py-2.5 rounded-full text-xs font-bold border border-foreground/10">
                                Annuler
                            </button>
                            <button onClick={confirmReject} className="px-5 py-2.5 rounded-full text-xs font-bold bg-rose-500 text-white hover:bg-rose-600">
                                Rejeter
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
