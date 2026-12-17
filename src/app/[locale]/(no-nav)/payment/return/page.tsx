'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useRouter } from '@/i18n/navigation';
import { PaymentsService } from '@/lib/services/PaymentsService';
import { Loader2, CheckCircle2, XCircle } from 'lucide-react';

/**
 * Page de retour après paiement via la Caisse Yowyob (YowYob Payment).
 * Reçoit ?ref={referenceId}&type={ORDER|RESERVATION|SUBSCRIPTION}&checkout={sessionId}&status={PAID|CANCELLED|EXPIRED}
 * et vérifie toujours la session côté serveur avant de confirmer.
 */
export default function PaymentReturnPage() {
    return (
        <Suspense fallback={
            <div className="min-h-[80vh] flex items-center justify-center">
                <Loader2 className="animate-spin text-accent" size={48} />
            </div>
        }>
            <PaymentReturnContent />
        </Suspense>
    );
}

function PaymentReturnContent() {
    const params = useSearchParams();
    const router = useRouter();
    const ref = params.get('ref') || '';
    const checkoutSessionId = params.get('checkout') || '';
    const [resolvedRef, setResolvedRef] = useState(ref);
    const [resolvedType, setResolvedType] = useState((params.get('type') || 'RESERVATION').toUpperCase());
    const [state, setState] = useState<'checking' | 'popup' | 'success' | 'failed' | 'timeout'>('checking');

    const getDestination = (typeValue: string, refValue: string) => {
        if (typeValue === 'ORDER') return '/shop/purchases';
        if (typeValue === 'SUBSCRIPTION') return '/artdashboard';
        return `/tickets/${refValue}`;
    };

    const getFallbackRoute = (typeValue: string) => {
        if (typeValue === 'ORDER') return '/shop/purchases';
        if (typeValue === 'SUBSCRIPTION') return '/artdashboard';
        return '/events';
    };

    useEffect(() => {
        // Cas popup : la fenêtre parente écoute déjà postMessage + polling.
        if (typeof window !== 'undefined' && window.opener && window.opener !== window) {
            setState('popup');
            const t = setTimeout(() => { try { window.close(); } catch { /* ignore */ } }, 1500);
            return () => clearTimeout(t);
        }

        if (!ref && !checkoutSessionId) {
            setState('failed');
            return;
        }

        let cancelled = false;
        let attempts = 0;

        const checkOnce = async (): Promise<boolean> => {
            try {
                const res = ref
                    ? await PaymentsService.getPaymentStatus(ref)
                    : await PaymentsService.getSessionStatus(checkoutSessionId);
                if (cancelled) return true;

                const finalRef = res.referenceId || ref;
                const finalType = (res.referenceType || resolvedType).toUpperCase();
                if (finalRef) setResolvedRef(finalRef);
                if (res.referenceType) setResolvedType(finalType);

                if (res.status === 'SUCCEEDED') {
                    setState('success');
                    router.push(getDestination(finalType, finalRef));
                    return true;
                }
                if (res.status === 'FAILED') {
                    setState('failed');
                    return true;
                }
            } catch {
                // Erreur réseau ponctuelle : on réessaie
            }
            return false;
        };

        // Vérification immédiate au chargement, puis polling de secours
        let timer: ReturnType<typeof setInterval> | null = null;
        void checkOnce().then((done) => {
            if (done || cancelled) return;
            timer = setInterval(async () => {
                attempts += 1;
                const finished = await checkOnce();
                if (finished && timer) {
                    clearInterval(timer);
                    return;
                }
                if (attempts >= 60 && timer) {
                    clearInterval(timer);
                    setState('timeout');
                }
            }, 3000);
        });

        return () => {
            cancelled = true;
            if (timer) clearInterval(timer);
        };
    }, [ref, checkoutSessionId, resolvedType, router]);

    return (
        <div className="min-h-[80vh] flex flex-col items-center justify-center px-6 text-center gap-6">
            {state === 'checking' && (
                <>
                    <Loader2 className="animate-spin text-accent" size={48} />
                    <p className="font-serif text-2xl">Vérification du paiement…</p>
                    <p className="text-foreground/50 text-sm max-w-md">Merci de patienter, nous vérifions votre session auprès de YowYob Payment.</p>
                </>
            )}
            {state === 'popup' && (
                <>
                    <CheckCircle2 className="text-green-500" size={48} />
                    <p className="font-serif text-2xl">Paiement traité</p>
                    <p className="text-foreground/50 text-sm max-w-md">Vous pouvez fermer cette fenêtre et revenir à l&apos;onglet précédent.</p>
                </>
            )}
            {state === 'success' && (
                <>
                    <CheckCircle2 className="text-green-500" size={48} />
                    <p className="font-serif text-2xl">Paiement confirmé</p>
                    <p className="text-foreground/50 text-sm">Redirection en cours…</p>
                </>
            )}
            {state === 'failed' && (
                <>
                    <XCircle className="text-red-500" size={48} />
                    <p className="font-serif text-2xl">Paiement non abouti</p>
                    <p className="text-foreground/50 text-sm max-w-md">La session a été annulée, a expiré ou n&apos;a pas pu être confirmée. Aucun montant n&apos;a été débité.</p>
                    <button onClick={() => router.push(getFallbackRoute(resolvedType))} className="mt-2 px-8 py-3 rounded-full bg-accent text-white text-xs uppercase tracking-[0.3em] font-bold">
                        Retour
                    </button>
                </>
            )}
            {state === 'timeout' && (
                <>
                    <Loader2 className="text-foreground/40" size={48} />
                    <p className="font-serif text-2xl">Vérification plus longue que prévu</p>
                    <p className="text-foreground/50 text-sm max-w-md">Si vous avez payé, votre opération sera validée sous peu.</p>
                    <button onClick={() => router.push(getDestination(resolvedType, resolvedRef))} className="mt-2 px-8 py-3 rounded-full border border-foreground/15 text-xs uppercase tracking-[0.3em] font-bold">
                        Continuer
                    </button>
                </>
            )}
        </div>
    );
}
