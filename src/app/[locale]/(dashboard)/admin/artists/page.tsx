'use client';

import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { RefreshCw, Search, CheckCircle, XCircle, ShieldCheck, Building2, BadgeCheck, Users, Trash2 } from 'lucide-react';
import { useBusinessActors, useOrganizations, useGovernBusinessActor, useGovernOrganization } from '@/hooks/admin/useGovernance';
import { Skeleton } from '@/components/ui/Skeleton';
import ConfirmModal from '@/components/ui/ConfirmModal';
import GovernanceActionModal, { type GovernanceTarget } from '@/components/admin/GovernanceActionModal';
import { AdminArtistService } from '@/services/admin/artist.service';
import { toast } from '@/lib/toast';
import type { RegisteredArtist } from '@/types/admin';

type TabKey = 'business-actors' | 'organizations' | 'artists';

export default function AdminGovernancePage() {
    const [tab, setTab] = useState<TabKey>('business-actors');
    const [search, setSearch] = useState('');
    const [target, setTarget] = useState<GovernanceTarget | null>(null);
    const [artistToDelete, setArtistToDelete] = useState<RegisteredArtist | null>(null);
    const queryClient = useQueryClient();

    const ba = useBusinessActors('PENDING_REVIEW');
    const orgs = useOrganizations();
    const governBa = useGovernBusinessActor();
    const governOrg = useGovernOrganization();
    const allArtists = useQuery({
        queryKey: ['admin', 'artists', 'all'],
        queryFn: () => AdminArtistService.getAllArtists(),
        refetchOnWindowFocus: false,
    });
    const deleteArtist = useMutation({
        mutationFn: (id: string) => AdminArtistService.deleteArtist(id),
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ['admin', 'artists', 'all'] });
            setArtistToDelete(null);
            toast.success('Peintre supprimé');
        },
        onError: (error) => toast.error(error, 'Suppression'),
    });

    const loading = tab === 'business-actors' ? ba.isLoading : tab === 'organizations' ? orgs.isLoading : allArtists.isLoading;
    const fetching = tab === 'business-actors' ? ba.isFetching : tab === 'organizations' ? orgs.isFetching : allArtists.isFetching;
    const refetch = () => (tab === 'business-actors' ? ba.refetch() : tab === 'organizations' ? orgs.refetch() : allArtists.refetch());

    const baRows = useMemo(() => filterBa(ba.data ?? [], search), [ba.data, search]);
    const orgRows = useMemo(() => filterOrg(orgs.data ?? [], search), [orgs.data, search]);
    const artistRows = useMemo(() => {
        const query = search.trim().toLocaleLowerCase();
        return [...(allArtists.data ?? [])]
            .filter((artist) => !query || [artist.name, artist.email, artist.slug, artist.status]
                .some((value) => value.toLocaleLowerCase().includes(query)))
            .sort((a, b) => (a.name || a.email).localeCompare(b.name || b.email, 'fr'));
    }, [allArtists.data, search]);

    return (
        <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                    <h1 className="font-serif text-3xl font-bold mb-1">Gouvernance</h1>
                    <p className="text-foreground/50 text-sm">
                        Nouveau pipeline KSM — approuver d&apos;abord le Business Actor, puis l&apos;organisation.
                    </p>
                </div>
                <button
                    onClick={() => void refetch()}
                    disabled={fetching}
                    className="inline-flex items-center gap-2 px-4 py-2.5 border border-foreground/20 rounded-full text-xs uppercase tracking-widest font-bold hover:border-accent transition-all"
                >
                    <RefreshCw size={14} className={fetching ? 'animate-spin' : ''} />
                    Actualiser
                </button>
            </div>

            {/* Tabs */}
            <div className="flex gap-2 mb-6">
                <TabButton active={tab === 'business-actors'} onClick={() => setTab('business-actors')} icon={<BadgeCheck size={14} />}>
                    Business Actors {ba.data ? `(${ba.data.length})` : ''}
                </TabButton>
                <TabButton active={tab === 'organizations'} onClick={() => setTab('organizations')} icon={<Building2 size={14} />}>
                    Organisations {orgs.data ? `(${orgs.data.length})` : ''}
                </TabButton>
                <TabButton active={tab === 'artists'} onClick={() => setTab('artists')} icon={<Users size={14} />}>
                    Tous les peintres {allArtists.data ? `(${allArtists.data.length})` : ''}
                </TabButton>
            </div>

            <div className="relative mb-6">
                <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-foreground/30" />
                <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Rechercher…"
                    className="w-full pl-11 pr-4 py-3 bg-foreground/5 border border-foreground/10 rounded-xl text-sm outline-none focus:border-accent"
                />
            </div>

            <div className="rounded-2xl border border-foreground/10 overflow-hidden">
                {loading ? (
                    <div className="p-8 space-y-3">
                        {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-14 w-full rounded-xl" />)}
                    </div>
                ) : tab === 'business-actors' ? (
                    <GovernanceTable
                        columns={['Business Actor', 'NIU / RC', 'Statut kernel', 'Statut local', 'Actions']}
                        empty="Aucun Business Actor en attente."
                        rows={baRows.map((b) => ({
                            id: b.businessActorId,
                            cells: [
                                <div key="n"><p className="font-semibold">{b.name || b.code || '—'}</p><p className="text-xs text-foreground/40">{b.artistEmail || b.businessActorId}</p></div>,
                                <span key="niu" className="font-mono text-xs">{b.niu || '—'}{b.tradeRegistryNumber ? ` · ${b.tradeRegistryNumber}` : ''}</span>,
                                <Badge key="gs">{b.governanceStatus || '—'}</Badge>,
                                <Badge key="ls" tone="muted">{b.localStatus || '—'}</Badge>,
                            ],
                            onApprove: () => setTarget({ kind: 'business-actor', id: b.businessActorId, label: b.name || b.artistEmail || b.businessActorId, action: 'approve' }),
                            onReject: () => setTarget({ kind: 'business-actor', id: b.businessActorId, label: b.name || b.artistEmail || b.businessActorId, action: 'reject' }),
                        }))}
                    />
                ) : tab === 'organizations' ? (
                    <GovernanceTable
                        columns={['Organisation', 'Code', 'Statut kernel', 'Statut local', 'Actions']}
                        empty="Aucune organisation à gouverner."
                        rows={orgRows.map((o) => ({
                            id: o.organizationId,
                            cells: [
                                <div key="n"><p className="font-semibold">{o.shortName || o.longName || '—'}</p><p className="text-xs text-foreground/40">{o.artistEmail || o.organizationId}</p></div>,
                                <span key="c" className="font-mono text-xs">{o.code || '—'}</span>,
                                <Badge key="gs">{o.status || '—'}</Badge>,
                                <Badge key="ls" tone="muted">{o.localStatus || '—'}</Badge>,
                            ],
                            onApprove: () => setTarget({ kind: 'organization', id: o.organizationId, label: o.shortName || o.artistEmail || o.organizationId, action: 'approve' }),
                            onReject: () => setTarget({ kind: 'organization', id: o.organizationId, label: o.shortName || o.artistEmail || o.organizationId, action: 'reject' }),
                        }))}
                    />
                ) : allArtists.isError ? (
                    <div className="p-8 text-center text-rose-500">
                        <p>Impossible de charger la liste des peintres.</p>
                        <button onClick={() => void allArtists.refetch()} className="mt-3 underline">Réessayer</button>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-foreground/5 text-left">
                                <tr>
                                    <th className="px-4 py-3 text-[10px] uppercase tracking-widest font-bold">Peintre</th>
                                    <th className="px-4 py-3 text-[10px] uppercase tracking-widest font-bold">E-mail</th>
                                    <th className="px-4 py-3 text-[10px] uppercase tracking-widest font-bold">Statut</th>
                                    <th className="px-4 py-3 text-[10px] uppercase tracking-widest font-bold">Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {artistRows.map((artist) => (
                                    <tr key={artist.id} className="border-t border-foreground/5 hover:bg-foreground/[0.02]">
                                        <td className="px-4 py-3">
                                            <p className="font-semibold">{artist.name || '—'}</p>
                                            <p className="font-mono text-xs text-foreground/40">@{artist.slug}</p>
                                        </td>
                                        <td className="px-4 py-3 text-foreground/60">{artist.email}</td>
                                        <td className="px-4 py-3">
                                            <Badge tone="muted">{artist.status}</Badge>
                                        </td>
                                        <td className="px-4 py-3">
                                            <button
                                                onClick={() => setArtistToDelete(artist)}
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-rose-400 text-rose-500 rounded-lg text-xs font-bold hover:bg-rose-500/10"
                                            >
                                                <Trash2 size={14} />
                                                Supprimer
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {artistRows.length === 0 && (
                            <p className="p-8 text-center text-foreground/50 italic">
                                {search.trim() ? 'Aucun peintre ne correspond à la recherche.' : 'Aucun peintre enregistré.'}
                            </p>
                        )}
                    </div>
                )}
            </div>

            <div className="mt-4 flex items-start gap-2 text-xs text-foreground/40">
                <ShieldCheck size={14} className="shrink-0 mt-0.5" />
                <p>Les décisions relaient votre JWT admin à la gouvernance Kernel. Si un code MFA est requis, reconnectez-vous : le MFA est traité à la connexion.</p>
            </div>

            <GovernanceActionModal
                target={target}
                onClose={() => setTarget(null)}
                governBa={governBa}
                governOrg={governOrg}
            />
            <ConfirmModal
                isOpen={artistToDelete !== null}
                onClose={() => {
                    if (!deleteArtist.isPending) setArtistToDelete(null);
                }}
                onConfirm={() => {
                    if (artistToDelete) deleteArtist.mutate(artistToDelete.id);
                }}
                title="Supprimer définitivement ce peintre ?"
                message={`Le compte de ${artistToDelete?.name || artistToDelete?.email || 'ce peintre'} et ses contenus associés seront supprimés définitivement.`}
                confirmLabel="Supprimer"
                variant="danger"
                isLoading={deleteArtist.isPending}
            />
        </div>
    );
}

/* ── UI helpers ── */
function TabButton({ active, onClick, icon, children }: { active: boolean; onClick: () => void; icon: React.ReactNode; children: React.ReactNode }) {
    return (
        <button
            onClick={onClick}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold uppercase tracking-widest transition-all
                ${active ? 'bg-accent text-white' : 'border border-foreground/15 text-foreground/60 hover:border-accent'}`}
        >
            {icon}{children}
        </button>
    );
}

function Badge({ children, tone = 'accent' }: { children: React.ReactNode; tone?: 'accent' | 'muted' }) {
    return (
        <span className={`px-2 py-1 rounded-full text-xs font-bold ${tone === 'accent' ? 'bg-accent/10 text-accent' : 'bg-foreground/10 text-foreground/60'}`}>
            {children}
        </span>
    );
}

interface Row { id: string; cells: React.ReactNode[]; onApprove: () => void; onReject: () => void }

function GovernanceTable({ columns, rows, empty }: { columns: string[]; rows: Row[]; empty: string }) {
    return (
        <div className="overflow-x-auto">
            <table className="w-full text-sm">
                <thead className="bg-foreground/5 text-left">
                    <tr>
                        {columns.map((c) => (
                            <th key={c} className="px-4 py-3 text-[10px] uppercase tracking-widest font-bold">{c}</th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((r) => (
                        <tr key={r.id} className="border-t border-foreground/5 hover:bg-foreground/[0.02]">
                            {r.cells.map((cell, i) => <td key={i} className="px-4 py-3 align-middle">{cell}</td>)}
                            <td className="px-4 py-3">
                                <div className="flex gap-2">
                                    <button onClick={r.onApprove} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500 text-white rounded-lg text-xs font-bold hover:bg-emerald-600">
                                        <CheckCircle size={14} />Approuver
                                    </button>
                                    <button onClick={r.onReject} className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-rose-400 text-rose-500 rounded-lg text-xs font-bold hover:bg-rose-500/10">
                                        <XCircle size={14} />Rejeter
                                    </button>
                                </div>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
            {rows.length === 0 && <p className="p-8 text-center text-foreground/50 italic">{empty}</p>}
        </div>
    );
}

function filterBa<T extends { name?: string; code?: string; artistEmail?: string; niu?: string }>(rows: T[], q: string): T[] {
    const s = q.toLowerCase().trim();
    if (!s) return rows;
    return rows.filter((r) => [r.name, r.code, r.artistEmail, r.niu].filter(Boolean).some((v) => v!.toLowerCase().includes(s)));
}

function filterOrg<T extends { shortName?: string; longName?: string; code?: string; artistEmail?: string }>(rows: T[], q: string): T[] {
    const s = q.toLowerCase().trim();
    if (!s) return rows;
    return rows.filter((r) => [r.shortName, r.longName, r.code, r.artistEmail].filter(Boolean).some((v) => v!.toLowerCase().includes(s)));
}
