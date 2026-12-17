'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AdministrationService } from '@/lib/services/AdministrationService';
import { formatPrice } from '@/lib/utils';
import { Skeleton } from '@/components/ui/Skeleton';
import { toast } from '@/lib/toast';
import {
    CreditCard,
    Wallet,
    RefreshCw,
    TrendingUp,
    CheckCircle2,
    Clock,
    XCircle,
    Coins
} from 'lucide-react';

export default function AdminPaymentsPage() {
    const queryClient = useQueryClient();
    const [statusFilter, setStatusFilter] = useState<string>('ALL');
    const [refreshingRef, setRefreshingRef] = useState<string | null>(null);

    const { data: paymentOverview, isLoading: paymentsLoading } = useQuery({
        queryKey: ['admin', 'payments'],
        queryFn: () => AdministrationService.getAllPlatformPayments(),
    });

    const { data: wallets, isLoading: walletsLoading } = useQuery({
        queryKey: ['admin', 'wallets'],
        queryFn: () => AdministrationService.getAllPlatformWallets(),
    });

    const { data: kernelOrders, isLoading: kernelLoading } = useQuery({
        queryKey: ['admin', 'kernel-orders'],
        queryFn: () => AdministrationService.getKernelPaymentOrders(30),
    });

    const payments = (paymentOverview?.payments || []) as Array<Record<string, any>>;
    const filteredPayments = statusFilter === 'ALL'
        ? payments
        : payments.filter((p) => p.status === statusFilter);

    const handleForceRefresh = async (referenceId: string) => {
        setRefreshingRef(referenceId);
        try {
            const res = await AdministrationService.refreshPayment(referenceId);
            toast.success(`Statut synchronisé : ${res.status}`);
            queryClient.invalidateQueries({ queryKey: ['admin', 'payments'] });
            queryClient.invalidateQueries({ queryKey: ['admin', 'wallets'] });
        } catch (err) {
            toast.error(err, 'Synchronisation impossible');
        } finally {
            setRefreshingRef(null);
        }
    };

    return (
        <div className="space-y-8">
            <div>
                <h1 className="font-serif text-3xl md:text-4xl font-bold mb-2 flex items-center gap-3">
                    <CreditCard className="text-accent" size={34} />
                    Paiements & Portefeuilles
                </h1>
                <p className="text-foreground/50 text-sm">
                    Supervision financière de la plateforme : volume des ventes, commissions, wallets artistes et ordres Kernel 12-payment-plan.
                </p>
            </div>

            {/* KPIs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-6 rounded-2xl border border-foreground/10 bg-foreground/[0.02]">
                    <div className="flex items-center justify-between mb-3">
                        <span className="text-[10px] uppercase tracking-widest text-foreground/40 font-bold">Volume des ventes</span>
                        <TrendingUp size={18} className="text-emerald-500" />
                    </div>
                    {paymentsLoading ? <Skeleton className="h-8 w-28" /> : (
                        <p className="font-serif text-3xl font-bold text-emerald-600">
                            {formatPrice(paymentOverview?.totalSalesVolume || 0)}
                        </p>
                    )}
                </div>

                <div className="p-6 rounded-2xl border border-foreground/10 bg-foreground/[0.02]">
                    <div className="flex items-center justify-between mb-3">
                        <span className="text-[10px] uppercase tracking-widest text-foreground/40 font-bold">Revenus plateforme (est.)</span>
                        <Coins size={18} className="text-accent" />
                    </div>
                    {paymentsLoading ? <Skeleton className="h-8 w-28" /> : (
                        <p className="font-serif text-3xl font-bold text-accent">
                            {formatPrice(paymentOverview?.estimatedPlatformRevenue || 0)}
                        </p>
                    )}
                </div>

                <div className="p-6 rounded-2xl border border-foreground/10 bg-foreground/[0.02]">
                    <div className="flex items-center justify-between mb-3">
                        <span className="text-[10px] uppercase tracking-widest text-foreground/40 font-bold">Paiements réussis</span>
                        <CheckCircle2 size={18} className="text-emerald-500" />
                    </div>
                    {paymentsLoading ? <Skeleton className="h-8 w-16" /> : (
                        <p className="font-serif text-3xl font-bold">
                            {paymentOverview?.succeededCount ?? 0}
                        </p>
                    )}
                </div>

                <div className="p-6 rounded-2xl border border-foreground/10 bg-foreground/[0.02]">
                    <div className="flex items-center justify-between mb-3">
                        <span className="text-[10px] uppercase tracking-widest text-foreground/40 font-bold">En attente / Échecs</span>
                        <Clock size={18} className="text-amber-500" />
                    </div>
                    {paymentsLoading ? <Skeleton className="h-8 w-20" /> : (
                        <p className="font-serif text-3xl font-bold">
                            {paymentOverview?.pendingCount ?? 0} <span className="text-sm text-rose-500">/ {paymentOverview?.failedCount ?? 0}</span>
                        </p>
                    )}
                </div>
            </div>

            {/* Payments Table */}
            <div className="rounded-2xl border border-foreground/10 overflow-hidden">
                <div className="px-6 py-4 border-b border-foreground/10 flex flex-wrap items-center justify-between gap-4">
                    <h2 className="font-semibold text-sm flex items-center gap-2">
                        <CreditCard size={16} className="text-accent" /> Transactions Paiement Plateforme
                    </h2>
                    <div className="flex gap-2">
                        {['ALL', 'SUCCEEDED', 'PENDING', 'FAILED'].map((st) => (
                            <button
                                key={st}
                                onClick={() => setStatusFilter(st)}
                                className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider transition-all ${
                                    statusFilter === st ? 'bg-accent text-white' : 'bg-foreground/5 text-foreground/50'
                                }`}
                            >
                                {st}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="overflow-x-auto">
                    {paymentsLoading ? (
                        <div className="p-6 space-y-3">
                            <Skeleton className="h-10 w-full" />
                            <Skeleton className="h-10 w-full" />
                        </div>
                    ) : filteredPayments.length === 0 ? (
                        <div className="p-10 text-center text-sm text-foreground/40 italic">
                            Aucun paiement correspondant.
                        </div>
                    ) : (
                        <table className="w-full text-left border-collapse text-xs">
                            <thead>
                                <tr className="bg-foreground/[0.02] border-b border-foreground/10 text-[10px] uppercase tracking-widest text-foreground/40 font-bold">
                                    <th className="px-5 py-3">Référence</th>
                                    <th className="px-5 py-3">Acheteur</th>
                                    <th className="px-5 py-3">Tenant</th>
                                    <th className="px-5 py-3">Provider / Méthode</th>
                                    <th className="px-5 py-3">Montant</th>
                                    <th className="px-5 py-3">Statut</th>
                                    <th className="px-5 py-3 text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-foreground/5">
                                {filteredPayments.map((p) => (
                                    <tr key={p.id} className="hover:bg-foreground/[0.01]">
                                        <td className="px-5 py-3 font-mono">
                                            <span className="font-bold">{p.referenceType}</span> #{String(p.referenceId).slice(0, 8)}
                                        </td>
                                        <td className="px-5 py-3 text-foreground/70">{p.payerEmail || String(p.userId).slice(0, 8)}</td>
                                        <td className="px-5 py-3 font-mono text-foreground/60">{p.tenantId || '—'}</td>
                                        <td className="px-5 py-3">{p.provider || 'MYCOOLPAY'} · {p.method || 'MOBILE_MONEY'}</td>
                                        <td className="px-5 py-3 font-bold">{formatPrice(p.amount || 0)}</td>
                                        <td className="px-5 py-3">
                                            <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                                                p.status === 'SUCCEEDED'
                                                    ? 'bg-emerald-500/10 text-emerald-600'
                                                    : p.status === 'FAILED'
                                                    ? 'bg-rose-500/10 text-rose-500'
                                                    : 'bg-amber-500/10 text-amber-600'
                                            }`}>
                                                {p.status}
                                            </span>
                                        </td>
                                        <td className="px-5 py-3 text-right">
                                            {p.status === 'PENDING' && (
                                                <button
                                                    onClick={() => handleForceRefresh(p.referenceId)}
                                                    disabled={refreshingRef === p.referenceId}
                                                    className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-foreground/5 hover:bg-accent hover:text-white text-[10px] font-bold uppercase transition-all"
                                                >
                                                    <RefreshCw size={11} className={refreshingRef === p.referenceId ? 'animate-spin' : ''} />
                                                    Sync Kernel
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>

            {/* Artist Wallets */}
            <div className="rounded-2xl border border-foreground/10 overflow-hidden">
                <div className="px-6 py-4 border-b border-foreground/10 flex items-center justify-between">
                    <h2 className="font-semibold text-sm flex items-center gap-2">
                        <Wallet size={16} className="text-accent" /> Portefeuilles Artistes ({wallets?.length ?? 0})
                    </h2>
                </div>
                <div className="overflow-x-auto">
                    {walletsLoading ? (
                        <div className="p-6"><Skeleton className="h-12 w-full" /></div>
                    ) : !wallets || wallets.length === 0 ? (
                        <div className="p-8 text-center text-sm text-foreground/40 italic">Aucun portefeuille enregistré.</div>
                    ) : (
                        <table className="w-full text-left border-collapse text-xs">
                            <thead>
                                <tr className="bg-foreground/[0.02] border-b border-foreground/10 text-[10px] uppercase tracking-widest text-foreground/40 font-bold">
                                    <th className="px-5 py-3">Artiste</th>
                                    <th className="px-5 py-3">Solde</th>
                                    <th className="px-5 py-3">Blockchain Wallet</th>
                                    <th className="px-5 py-3">Kernel Wallet</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-foreground/5">
                                {wallets.map((w) => (
                                    <tr key={w.id}>
                                        <td className="px-5 py-3 font-medium">
                                            {w.artistName || 'Artiste'} <span className="text-foreground/40">({w.artistSlug})</span>
                                        </td>
                                        <td className="px-5 py-3 font-bold text-accent">{formatPrice(w.balance || 0)}</td>
                                        <td className="px-5 py-3 font-mono text-[10px] text-foreground/60">
                                            {w.blockchainFingerprint ? `${String(w.blockchainFingerprint).slice(0, 14)}…` : 'Non provisionné'}
                                        </td>
                                        <td className="px-5 py-3 font-mono text-[10px] text-foreground/60">
                                            {w.kernelWalletId ? String(w.kernelWalletId).slice(0, 12) + '…' : 'Auto au 1er retrait'}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>

            {/* Kernel Gateway Orders */}
            <div className="rounded-2xl border border-foreground/10 overflow-hidden">
                <div className="px-6 py-4 border-b border-foreground/10 flex items-center justify-between">
                    <h2 className="font-semibold text-sm flex items-center gap-2">
                        <XCircle size={16} className="text-accent opacity-0" />
                        Ordres Gateway Kernel (/api/payments/orders)
                    </h2>
                    <span className="text-[10px] uppercase tracking-widest text-foreground/40 font-bold">
                        {kernelOrders?.length ?? 0} ordres
                    </span>
                </div>
                <div className="overflow-x-auto">
                    {kernelLoading ? (
                        <div className="p-6"><Skeleton className="h-12 w-full" /></div>
                    ) : !kernelOrders || kernelOrders.length === 0 ? (
                        <div className="p-8 text-center text-sm text-foreground/40 italic">
                            Aucun ordre récent sur la passerelle Kernel.
                        </div>
                    ) : (
                        <table className="w-full text-left border-collapse text-xs">
                            <thead>
                                <tr className="bg-foreground/[0.02] border-b border-foreground/10 text-[10px] uppercase tracking-widest text-foreground/40 font-bold">
                                    <th className="px-5 py-3">Order ID</th>
                                    <th className="px-5 py-3">Service</th>
                                    <th className="px-5 py-3">Montant</th>
                                    <th className="px-5 py-3">Provider</th>
                                    <th className="px-5 py-3">Statut</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-foreground/5">
                                {kernelOrders.map((ko) => (
                                    <tr key={ko.id}>
                                        <td className="px-5 py-3 font-mono">{String(ko.id).slice(0, 16)}…</td>
                                        <td className="px-5 py-3">{ko.serviceCode}</td>
                                        <td className="px-5 py-3 font-bold">{formatPrice(ko.amount || 0)}</td>
                                        <td className="px-5 py-3">{ko.provider} ({ko.method})</td>
                                        <td className="px-5 py-3 font-bold">{ko.status}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
        </div>
    );
}
