// components/events/TicketReservation.tsx
'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { reserveTicket } from '@/lib/api/events';
import { monitorYowyobCheckout, openYowyobCheckoutPopup } from '@/lib/yowyobCheckout';
import type { Event } from '@/lib/types/event';

interface TicketReservationProps {
    event: Event;
    artistSlug?: string;
    onSuccess?: () => void;
}

export function TicketReservation({ event, artistSlug, onSuccess }: TicketReservationProps) {
    const user = useAuthStore((state) => state.user);
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [email, setEmail] = useState(user?.email || '');
    const [name, setName] = useState(user ? (user.firstName && user.lastName ? `${user.firstName} ${user.lastName}` : (user.artistName || user.firstName || user.email?.split('@')[0] || '')) : '');
    const [error, setError] = useState('');
    const [paymentProcessing, setPaymentProcessing] = useState(false);
    const stopMonitorRef = useRef<(() => void) | null>(null);

    useEffect(() => {
        return () => {
            stopMonitorRef.current?.();
        };
    }, []);

    const isSoldOut = event.status === 'FULL' || (event.maxAttendees
        ? event.currentAttendees >= event.maxAttendees
        : false);

    const handleReservation = async () => {
        if (!name || !email) {
            setError('Veuillez remplir tous les champs obligatoires');
            return;
        }

        // Ouverture synchrone de la popup YowYob Payment (anti-popup-blocker).
        let paymentWindow: Window | null = null;
        if (event.eventType === 'PAID') {
            paymentWindow = openYowyobCheckoutPopup();
        }

        setLoading(true);
        if (event.eventType === 'PAID') setPaymentProcessing(true);
        setError('');

        try {
            const reservation = await reserveTicket(event.id, {
                userName: name,
                userEmail: email,
                artistSlug: artistSlug,
                isPaid: event.eventType === 'PAID',
            });

            const enrichedTicket = {
                ...reservation,
                userName: name,
                userEmail: email,
                eventTitle: event.title,
                purchasedAt: new Date().toISOString()
            };
            localStorage.setItem(`ticket_${reservation.id}`, JSON.stringify(enrichedTicket));

            if (event.eventType === 'PAID') {
                const checkout = (reservation as { checkout?: { checkoutUrl?: string; redirectUrl?: string; sessionId?: string; checkoutSessionId?: string } })?.checkout;
                const checkoutUrl = checkout?.checkoutUrl || checkout?.redirectUrl;
                if (checkoutUrl) {
                    stopMonitorRef.current = monitorYowyobCheckout({
                        referenceId: reservation.id,
                        sessionId: checkout?.sessionId || checkout?.checkoutSessionId,
                        checkoutUrl,
                        popup: paymentWindow,
                        onPaid: () => {
                            if (onSuccess) onSuccess();
                            router.push(`/tickets/${reservation.id}`);
                        },
                        onFailed: () => {
                            setPaymentProcessing(false);
                            setLoading(false);
                            setError("Le paiement a échoué ou a été annulé. Aucun montant n'a été débité.");
                        },
                        onClosed: () => {
                            setPaymentProcessing(false);
                            setLoading(false);
                            setError("Fenêtre YowYob Payment fermée. Si vous avez déjà payé, votre billet sera validé sous peu.");
                        },
                        onTimeout: () => {
                            setPaymentProcessing(false);
                            setLoading(false);
                            setError("Session expirée. Si vous avez payé, consultez « Mes billets ».");
                        },
                    });
                    return;
                }
                try { paymentWindow?.close(); } catch { /* ignore */ }
                setError("Impossible d'initier la session YowYob Payment.");
                setLoading(false);
                setPaymentProcessing(false);
                return;
            }

            if (onSuccess) onSuccess();
            router.push(`/tickets/${reservation.id}`);
            setLoading(false);
        } catch (err: any) {
            try { paymentWindow?.close(); } catch { /* ignore */ }
            setError(err.message || 'Erreur lors de la réservation');
            setLoading(false);
            setPaymentProcessing(false);
        }
    };

    if (isSoldOut) {
        return (
            <div className="bg-red-50/50 dark:bg-red-900/10 border border-red-100 dark:border-red-900/20 rounded-[2rem] p-8 text-center backdrop-blur-sm">
                <p className="text-red-600 font-serif text-xl italic mb-1">Épuisé</p>
                <p className="text-red-500/60 text-xs uppercase tracking-widest font-bold">Toutes les places ont été réservées</p>
            </div>
        );
    }

    if (!user) {
        const redirectPath = artistSlug ? `/${artistSlug}/events/${event.id}` : `/events/${event.id}`;
        return (
            <div className="space-y-6">
                <button
                    onClick={() => window.location.href = `/login?redirect=${redirectPath}`}
                    className="w-full py-5 bg-accent text-white rounded-[2rem] font-bold text-sm uppercase tracking-[0.3em] hover:bg-accent/90 transition-all duration-500 shadow-[0_20px_40px_-10px_rgba(var(--accent-rgb),0.3)] hover:-translate-y-1 active:scale-95 flex items-center justify-center gap-3"
                >
                    Réserver mon billet
                </button>
                <p className="text-[10px] text-foreground/40 text-center uppercase tracking-widest font-medium">
                    Connexion requise pour réserver
                </p>
            </div>
        );
    }

    return (
        <div className="bg-white/40 dark:bg-white/5 backdrop-blur-xl rounded-[2.5rem] p-8 md:p-10 border border-white dark:border-white/10 shadow-inner">
            <h3 className="font-serif text-2xl font-light mb-8 uppercase tracking-tight text-foreground/80">
                {event.eventType === 'FREE' ? 'Réservation' : 'Billetterie'}
            </h3>

            {event.eventType === 'PAID' && (
                <div className="mb-8 p-6 bg-accent/10 rounded-[2rem] border border-accent/20">
                    <p className="text-4xl font-black text-accent tracking-tighter">
                        {event.price?.toLocaleString()} <span className="text-sm font-normal opacity-60">XAF</span>
                    </p>
                    <p className="text-[10px] uppercase tracking-widest text-accent/60 mt-1 font-bold">
                        Paiement via portefeuille YowYob Payment
                    </p>
                </div>
            )}

            <div className="space-y-6">
                <div>
                    <label className="block text-[10px] uppercase tracking-widest font-bold text-foreground/40 mb-2 ml-4">VOTRE NOM</label>
                    <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        disabled={loading || paymentProcessing}
                        className="w-full px-6 py-4 bg-white/50 dark:bg-white/5 border border-foreground/5 dark:border-white/10 rounded-2xl focus:outline-none focus:border-accent/40 focus:bg-white dark:focus:bg-white/10 transition-all text-sm font-medium disabled:opacity-50"
                        placeholder="Ex: Jean Dupont"
                    />
                </div>

                <div>
                    <label className="block text-[10px] uppercase tracking-widest font-bold text-foreground/40 mb-2 ml-4">VOTRE EMAIL</label>
                    <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        disabled={loading || paymentProcessing}
                        className="w-full px-6 py-4 bg-white/50 dark:bg-white/5 border border-foreground/5 dark:border-white/10 rounded-2xl focus:outline-none focus:border-accent/40 focus:bg-white dark:focus:bg-white/10 transition-all text-sm font-medium disabled:opacity-50"
                        placeholder="jean@exemple.com"
                    />
                </div>

                {error && (
                    <div className="px-4 py-3 bg-red-50 dark:bg-red-900/10 text-red-500 text-[10px] font-bold uppercase tracking-widest rounded-xl border border-red-100 dark:border-red-900/20">
                        {error}
                    </div>
                )}

                <button
                    onClick={handleReservation}
                    disabled={loading || paymentProcessing}
                    className="relative w-full py-5 bg-foreground text-background rounded-3xl font-bold text-[11px] uppercase tracking-[0.3em] hover:bg-accent hover:text-white transition-all duration-500 shadow-xl disabled:opacity-30 disabled:pointer-events-none mt-4 overflow-hidden"
                >
                    {paymentProcessing ? (
                        <span className="flex items-center justify-center gap-3">
                            <span className="w-4 h-4 border-2 border-background/30 border-t-background rounded-full animate-spin" />
                            Validation sur YowYob Payment...
                        </span>
                    ) : loading ? (
                        <span className="flex items-center justify-center gap-3">
                            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            Traitement...
                        </span>
                    ) : (
                        event.eventType === 'FREE' ? 'Confirmer la réservation' : 'Payer avec YowYob Payment'
                    )}
                </button>
            </div>

            {paymentProcessing && (
                <div className="absolute inset-0 z-50 bg-white/60 dark:bg-black/80 backdrop-blur-md flex flex-col items-center justify-center p-8 text-center animate-in fade-in duration-500 rounded-[2.5rem]">
                    <div className="relative w-20 h-20 mb-6">
                        <div className="absolute inset-0 border-4 border-accent/10 rounded-full"></div>
                        <div className="absolute inset-0 border-4 border-accent border-t-transparent rounded-full animate-spin"></div>
                    </div>
                    <p className="font-serif text-xl italic text-foreground/80 mb-2">Règlement sur YowYob Payment</p>
                    <p className="text-[10px] uppercase tracking-[0.4em] text-accent font-black animate-pulse">Ne pas fermer cette fenêtre</p>
                </div>
            )}

            <p className="text-[10px] text-foreground/30 text-center mt-8 italic">
                Un billet sécurisé vous sera transmis instantanément après validation
            </p>
        </div>
    );
}
