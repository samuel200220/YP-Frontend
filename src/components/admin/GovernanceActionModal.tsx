'use client';

import { useEffect, useState } from 'react';
import { X, Loader2, CheckCircle2, AlertTriangle, ShieldAlert } from 'lucide-react';
import type { UseMutationResult } from '@tanstack/react-query';
import { getApiErrorMessage } from '@/lib/api-error-handler';
import { toast } from '@/lib/toast';

export interface GovernanceTarget {
    kind: 'business-actor' | 'organization';
    id: string;
    label: string;
    action: 'approve' | 'reject';
}

type GovernMutation = UseMutationResult<unknown, unknown, { id: string; action: 'approve' | 'reject'; reason?: string }, unknown>;

interface Props {
    target: GovernanceTarget | null;
    onClose: () => void;
    governBa: GovernMutation;
    governOrg: GovernMutation;
}

export default function GovernanceActionModal({ target, onClose, governBa, governOrg }: Props) {
    const [reason, setReason] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [mfaRequired, setMfaRequired] = useState(false);

    useEffect(() => {
        if (target) { setReason(''); setError(null); setMfaRequired(false); }
    }, [target]);

    if (!target) return null;

    const isBa = target.kind === 'business-actor';
    const isApprove = target.action === 'approve';
    const mutation = isBa ? governBa : governOrg;

    const kindLabel = isBa ? 'le Business Actor' : "l'organisation";
    const title = isApprove ? `Approuver ${kindLabel}` : `Rejeter ${kindLabel}`;

    const submit = async () => {
        setError(null);
        setMfaRequired(false);
        try {
            await mutation.mutateAsync({ id: target.id, action: target.action, reason: reason.trim() || undefined });
            toast.success(
                isApprove ? 'Approbation enregistrée' : 'Rejet enregistré',
                isBa
                    ? (isApprove ? 'Le Business Actor peut désormais créer son organisation.' : 'Le Business Actor a été rejeté.')
                    : (isApprove ? "L'espace de l'artiste est maintenant actif." : "L'organisation a été rejetée."),
            );
            onClose();
        } catch (err) {
            const message = getApiErrorMessage(err);
            if (message.toUpperCase().includes('MFA_REQUIRED')) {
                setMfaRequired(true);
                setError('Une validation MFA est requise côté Kernel. Le MFA est traité à la connexion : déconnectez-vous puis reconnectez-vous en saisissant le code MFA reçu par e-mail, puis réessayez.');
            } else {
                setError(message);
            }
        }
    };

    return (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
            <div className="relative bg-background w-full max-w-md rounded-2xl shadow-2xl border border-foreground/10 overflow-hidden">
                <div className="flex items-center justify-between p-6 border-b border-foreground/10">
                    <h2 className="font-serif text-xl font-bold">{title}</h2>
                    <button onClick={onClose} className="p-2 text-foreground/30 hover:text-foreground"><X size={18} /></button>
                </div>

                <div className="p-6 space-y-4">
                    <p className="text-sm text-foreground/70">
                        {isApprove ? 'Confirmer l’approbation de ' : 'Confirmer le rejet de '}
                        <strong>{target.label}</strong> ?
                    </p>

                    {isApprove && !isBa && (
                        <div className="flex items-start gap-2 p-3 rounded-xl bg-accent/5 border border-accent/20 text-sm text-foreground/70">
                            <CheckCircle2 size={16} className="text-accent shrink-0 mt-0.5" />
                            <p>L&apos;approbation active l&apos;espace de l&apos;artiste (schéma tenant + wallet).</p>
                        </div>
                    )}

                    <div>
                        <label className="text-[10px] uppercase tracking-widest font-bold text-foreground/40">
                            Motif {isApprove ? '(optionnel)' : '(recommandé)'}
                        </label>
                        <textarea
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            rows={2}
                            placeholder={isApprove ? 'Validation…' : 'Raison du rejet…'}
                            className="mt-1 w-full bg-foreground/5 border border-foreground/10 rounded-xl px-4 py-3 text-sm outline-none focus:border-accent resize-none"
                        />
                    </div>

                    {error && (
                        <div className={`flex items-start gap-3 p-4 rounded-xl border ${mfaRequired ? 'bg-amber-500/10 border-amber-500/20 text-amber-700' : 'bg-rose-500/10 border-rose-500/20 text-rose-600'}`}>
                            {mfaRequired ? <ShieldAlert size={20} className="shrink-0" /> : <AlertTriangle size={20} className="shrink-0" />}
                            <p className="text-sm">{error}</p>
                        </div>
                    )}
                </div>

                <div className="flex justify-end gap-3 p-6 border-t border-foreground/10">
                    <button onClick={onClose} className="px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-widest text-foreground/50 hover:bg-foreground/5">
                        Annuler
                    </button>
                    <button
                        onClick={() => void submit()}
                        disabled={mutation.isPending}
                        className={`px-6 py-2.5 rounded-full text-xs font-bold uppercase tracking-widest text-white disabled:opacity-50 flex items-center gap-2
                            ${isApprove ? 'bg-emerald-500 hover:bg-emerald-600' : 'bg-rose-500 hover:bg-rose-600'}`}
                    >
                        {mutation.isPending && <Loader2 size={14} className="animate-spin" />}
                        {isApprove ? 'Approuver' : 'Rejeter'}
                    </button>
                </div>
            </div>
        </div>
    );
}
