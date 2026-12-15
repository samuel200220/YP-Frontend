'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AdminArtistService } from '@/services/admin/artist.service';
import ConfirmModal from '@/components/ui/ConfirmModal';
import { toast } from '@/lib/toast';
import { usePendingArtists } from '@/hooks/admin/usePendingArtists';
import ArtistApprovalModal from '@/components/admin/ArtistApprovalModal';
import { Skeleton } from '@/components/ui/Skeleton';
import { Pagination } from '@/components/ui/Pagination';
import type { PendingArtist } from '@/types/admin';
import { RefreshCw, CheckCircle, Search, Trash2, XCircle } from 'lucide-react';

const PAGE_SIZE = 15;

const PENDING_STATUSES = ['ORGANIZATION_VALIDATION_REQUIRED', 'PENDING_APPROVAL', 'EMAIL_VERIFIED', 'PENDING_EMAIL'];

const STATUS_FILTERS = [
    { id: 'ALL', label: 'Tous' },
    { id: 'PENDING', label: 'En attente' },
    { id: 'ACTIVE', label: 'Actifs' },
    { id: 'REJECTED', label: 'Refusés' },
] as const;

type StatusFilter = (typeof STATUS_FILTERS)[number]['id'];

const statusGroup = (status: string): StatusFilter =>
    status === 'ACTIVE' ? 'ACTIVE' : status === 'REJECTED' ? 'REJECTED' : PENDING_STATUSES.includes(status) ? 'PENDING' : 'ALL';

const statusLabel = (status: string) =>
    ({ ACTIVE: 'Actif', REJECTED: 'Refusé' } as Record<string, string>)[status] ?? (statusGroup(status) === 'PENDING' ? 'En attente' : status);

/** Minuscules sans accents : « léonard » trouve « Leonard ». */
const normalize = (value: unknown) =>
    String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Tous les mots saisis doivent apparaître quelque part (nom, prénom, e-mail, identifiant…). */
function matches(query: string, values: unknown[]) {
    const words = normalize(query).split(/\s+/).filter(Boolean);
    if (words.length === 0) return true;
    const haystack = values.map(normalize).join(' ');
    return words.every((word) => haystack.includes(word));
}

function paginate<T>(items: T[], page: number) {
    const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
    const current = Math.min(page, totalPages);
    return { current, totalPages, rows: items.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE) };
}

function SearchInput({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) {
    return (
        <div className="relative">
            <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-foreground/30" />
            <input
                type="search"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                aria-label={placeholder}
                className="w-full pl-11 pr-4 py-3 bg-foreground/5 border border-foreground/10 rounded-xl text-sm outline-none focus:border-accent"
            />
        </div>
    );
}

export default function AdminArtistsPage() {
    const { data: artists, isLoading, error, refetch, isFetching } = usePendingArtists();
    const [search, setSearch] = useState('');
    const [pendingPage, setPendingPage] = useState(1);
    const [allSearch, setAllSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
    const [allPage, setAllPage] = useState(1);
    const [selectedArtist, setSelectedArtist] = useState<PendingArtist | null>(null);
    const [modalOpen, setModalOpen] = useState(false);
    const queryClient = useQueryClient();
    const [pendingAction, setPendingAction] = useState<{ kind: 'delete' | 'reject'; id: string; label: string } | null>(null);
    const [working, setWorking] = useState(false);

    const { data: allArtists, isLoading: loadingAll } = useQuery({
        queryKey: ['admin', 'artists', 'all'],
        queryFn: () => AdminArtistService.getAllArtists(),
        refetchOnWindowFocus: false,
    });

    const confirmAction = async () => {
        if (!pendingAction) return;
        setWorking(true);
        try {
            if (pendingAction.kind === 'delete') {
                await AdminArtistService.deleteArtist(pendingAction.id);
                toast.success('Peintre supprimé');
            } else {
                await AdminArtistService.rejectArtist(pendingAction.id);
                toast.success('Demande refusée');
            }
            await queryClient.invalidateQueries({ queryKey: ['admin', 'artists'] });
            setPendingAction(null);
        } catch (err) {
            toast.error(err, pendingAction.kind === 'delete' ? 'Suppression' : 'Refus');
        } finally {
            setWorking(false);
        }
    };

    const artistLabel = (a: { artistName?: string; firstName?: string; lastName?: string; email: string }) =>
        a.artistName || `${a.firstName ?? ''} ${a.lastName ?? ''}`.trim() || a.email;

    const filtered = (artists ?? []).filter((a) =>
        matches(search, [a.firstName, a.lastName, a.artistName, a.email, a.slug]),
    );
    const pendingPaged = paginate(filtered, pendingPage);

    const registered = [...(allArtists ?? [])].sort((a, b) => (a.name || a.email).localeCompare(b.name || b.email, 'fr'));
    const statusCounts = registered.reduce(
        (acc, a) => ({ ...acc, [statusGroup(a.status)]: (acc[statusGroup(a.status)] ?? 0) + 1 }),
        { ALL: registered.length } as Record<StatusFilter, number>,
    );
    const filteredAll = registered.filter(
        (a) => (statusFilter === 'ALL' || statusGroup(a.status) === statusFilter) && matches(allSearch, [a.name, a.email, a.slug]),
    );
    const allPaged = paginate(filteredAll, allPage);

    const handleApprove = (artist: PendingArtist) => {
        setSelectedArtist(artist);
        setModalOpen(true);
    };

    return (
        <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                <div>
                    <h1 className="font-serif text-3xl font-bold mb-1">Peintres à vérifier</h1>
                    <p className="text-foreground/50 text-sm">
                        Un peintre ne peut rien publier tant que vous n&apos;avez pas vérifié son dossier.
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

            <div className="mb-3">
                <SearchInput
                    value={search}
                    onChange={(value) => { setSearch(value); setPendingPage(1); }}
                    placeholder="Rechercher une demande : nom, e-mail, identifiant…"
                />
            </div>
            <p className="mb-6 text-xs text-foreground/50">
                {filtered.length} demande{filtered.length > 1 ? 's' : ''}
                {search.trim() ? ` sur ${(artists ?? []).length}` : ''}
            </p>

            {error && (
                <div className="mb-6 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 text-sm">
                    Impossible de charger les artistes en attente.
                </div>
            )}

            <div className="rounded-2xl border border-foreground/10 overflow-hidden">
                {isLoading ? (
                    <div className="p-8 space-y-3">
                        {Array.from({ length: 5 }).map((_, i) => (
                            <Skeleton key={i} className="h-14 w-full rounded-xl" />
                        ))}
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-foreground/5 text-left">
                                <tr>
                                    <th className="px-4 py-3 text-[10px] uppercase tracking-widest font-bold">Artiste</th>
                                    <th className="px-4 py-3 text-[10px] uppercase tracking-widest font-bold">Email</th>
                                    <th className="px-4 py-3 text-[10px] uppercase tracking-widest font-bold">Slug</th>
                                    <th className="px-4 py-3 text-[10px] uppercase tracking-widest font-bold">Statut</th>
                                    <th className="px-4 py-3 text-[10px] uppercase tracking-widest font-bold">Inscription</th>
                                    <th className="px-4 py-3 text-[10px] uppercase tracking-widest font-bold">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {pendingPaged.rows.map((artist) => (
                                    <tr key={artist.id} className="border-t border-foreground/5 hover:bg-foreground/[0.02]">
                                        <td className="px-4 py-3">
                                            <p className="font-semibold">{artist.artistName || '—'}</p>
                                            <p className="text-xs text-foreground/40">{artist.firstName} {artist.lastName}</p>
                                        </td>
                                        <td className="px-4 py-3 text-foreground/60">{artist.email}</td>
                                        <td className="px-4 py-3 font-mono text-xs">@{artist.slug}</td>
                                        <td className="px-4 py-3">
                                            <span className="px-2 py-1 rounded-full bg-accent/10 text-accent text-xs font-bold">
                                                {artist.status}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-foreground/50 text-xs">
                                            {artist.createdAt
                                                ? new Date(artist.createdAt).toLocaleDateString('fr-FR')
                                                : '—'}
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex flex-wrap gap-2">
                                                <button
                                                    onClick={() => handleApprove(artist)}
                                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-accent text-white rounded-lg text-xs font-bold hover:bg-accent/90"
                                                >
                                                    <CheckCircle size={14} />
                                                    Examiner et approuver
                                                </button>
                                                <button
                                                    onClick={() => setPendingAction({ kind: 'reject', id: artist.id, label: artistLabel(artist) })}
                                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-foreground/15 rounded-lg text-xs font-bold hover:border-accent hover:text-accent"
                                                >
                                                    <XCircle size={14} />
                                                    Refuser
                                                </button>
                                                <button
                                                    onClick={() => setPendingAction({ kind: 'delete', id: artist.id, label: artistLabel(artist) })}
                                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-red-500/20 text-red-500 rounded-lg text-xs font-bold hover:bg-red-500/10"
                                                >
                                                    <Trash2 size={14} />
                                                    Supprimer
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {filtered.length === 0 && (
                            <p className="p-8 text-center text-foreground/50 italic">
                                {search.trim() ? 'Aucune demande ne correspond à votre recherche.' : 'Aucun peintre à vérifier.'}
                            </p>
                        )}
                    </div>
                )}
            </div>
            <Pagination currentPage={pendingPaged.current} totalPages={pendingPaged.totalPages} onPageChange={setPendingPage} className="py-4" />

            <h2 className="font-serif text-2xl font-bold mt-12 mb-1">Tous les peintres</h2>
            <p className="text-foreground/50 text-sm mb-4">
                Demandes, comptes actifs et demandes refusées. La suppression est définitive.
            </p>
            <div className="mb-3">
                <SearchInput
                    value={allSearch}
                    onChange={(value) => { setAllSearch(value); setAllPage(1); }}
                    placeholder="Rechercher un peintre : nom, e-mail, identifiant…"
                />
            </div>
            <div role="group" aria-label="Filtrer par statut" className="mb-3 flex flex-wrap items-center gap-2">
                {STATUS_FILTERS.map(({ id, label }) => (
                    <button
                        key={id}
                        type="button"
                        aria-pressed={statusFilter === id}
                        onClick={() => { setStatusFilter(id); setAllPage(1); }}
                        className={`px-3 py-1.5 rounded-full border text-xs font-bold ${
                            statusFilter === id ? 'border-accent bg-accent/10 text-accent' : 'border-foreground/15 text-foreground/60 hover:border-accent'
                        }`}
                    >
                        {label} <span className="opacity-60">({statusCounts[id] ?? 0})</span>
                    </button>
                ))}
            </div>
            <p className="mb-4 text-xs text-foreground/50">
                {filteredAll.length} peintre{filteredAll.length > 1 ? 's' : ''} sur {registered.length}
                {filteredAll.length > PAGE_SIZE ? ` — page ${allPaged.current} sur ${allPaged.totalPages}` : ''}
            </p>
            <div className="rounded-2xl border border-foreground/10 overflow-hidden">
                {loadingAll ? (
                    <div className="p-8"><Skeleton className="h-24 w-full rounded-xl" /></div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-foreground/5 text-left">
                                <tr>
                                    <th className="px-4 py-3 text-[10px] uppercase tracking-widest font-bold">Peintre</th>
                                    <th className="px-4 py-3 text-[10px] uppercase tracking-widest font-bold">Email</th>
                                    <th className="px-4 py-3 text-[10px] uppercase tracking-widest font-bold">Statut</th>
                                    <th className="px-4 py-3 text-[10px] uppercase tracking-widest font-bold">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {allPaged.rows.map((a) => (
                                        <tr key={a.id} className="border-t border-foreground/5 hover:bg-foreground/[0.02]">
                                            <td className="px-4 py-3">
                                                <p className="font-semibold">{a.name || '—'}</p>
                                                <p className="font-mono text-xs text-foreground/40">@{a.slug}</p>
                                            </td>
                                            <td className="px-4 py-3 text-foreground/60">{a.email}</td>
                                            <td className="px-4 py-3">
                                                <span className="px-2 py-1 rounded-full bg-foreground/5 text-xs font-bold">{statusLabel(a.status)}</span>
                                            </td>
                                            <td className="px-4 py-3">
                                                <button
                                                    onClick={() => setPendingAction({ kind: 'delete', id: a.id, label: a.name || a.email })}
                                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-red-500/20 text-red-500 rounded-lg text-xs font-bold hover:bg-red-500/10"
                                                >
                                                    <Trash2 size={14} />
                                                    Supprimer
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                            </tbody>
                        </table>
                        {filteredAll.length === 0 && (
                            <p className="p-8 text-center text-foreground/50 italic">
                                {registered.length === 0 ? 'Aucun peintre enregistré.' : 'Aucun peintre ne correspond à votre recherche.'}
                            </p>
                        )}
                    </div>
                )}
            </div>
            <Pagination currentPage={allPaged.current} totalPages={allPaged.totalPages} onPageChange={setAllPage} className="py-4" />

            <ConfirmModal
                isOpen={!!pendingAction}
                onClose={() => !working && setPendingAction(null)}
                onConfirm={() => void confirmAction()}
                isLoading={working}
                title={pendingAction?.kind === 'delete' ? 'Supprimer ce peintre ?' : 'Refuser cette demande ?'}
                message={
                    pendingAction?.kind === 'delete'
                        ? `Supprimer définitivement ${pendingAction.label} ? Son compte, ses fiches, ses roadmaps, son portefeuille et son espace d'œuvres seront effacés. Cette action est irréversible.`
                        : `Refuser la demande de ${pendingAction?.label ?? ''} ? Le peintre ne pourra pas publier.`
                }
                confirmLabel={pendingAction?.kind === 'delete' ? 'Supprimer' : 'Refuser'}
                variant={pendingAction?.kind === 'delete' ? 'danger' : 'warning'}
            />

            <ArtistApprovalModal
                artist={selectedArtist}
                open={modalOpen}
                onClose={() => { setModalOpen(false); setSelectedArtist(null); }}
                onSuccess={() => void refetch()}
            />
        </div>
    );
}
