'use client';

import { useState } from 'react';
import {
    Mail, BadgeCheck, Building2, Store, ShieldCheck, Clock,
    Loader2, RefreshCw, AlertTriangle, CheckCircle2,
} from 'lucide-react';
import { useProvisioningStatus, useBecomeBusinessActor, useCreateOrganization } from '@/hooks/artist/useProvisioning';
import { getApiErrorMessage } from '@/lib/api-error-handler';
import { toast } from '@/lib/toast';
import type { BecomeBusinessActorRequest, CreateArtistOrganizationRequest } from '@/types/provisioning';

const STEPS = [
    { key: 'PENDING_EMAIL', label: 'Vérification e-mail', icon: Mail },
    { key: 'EMAIL_VERIFIED', label: 'Devenir Business Actor', icon: BadgeCheck },
    { key: 'BA_PENDING_APPROVAL', label: 'Validation du BA', icon: Clock },
    { key: 'BA_APPROVED', label: 'Créer l’organisation', icon: Building2 },
    { key: 'ORG_PENDING_APPROVAL', label: 'Validation de l’organisation', icon: Clock },
    { key: 'ACTIVE', label: 'Espace actif', icon: Store },
];

export default function ProvisioningStepper({ onActive }: { onActive?: () => void }) {
    const { data: status, isLoading, isFetching, refetch, error } = useProvisioningStatus();

    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center py-24 gap-3 text-foreground/50">
                <Loader2 className="animate-spin text-accent" size={28} />
                <p className="text-sm">Chargement de votre parcours…</p>
            </div>
        );
    }

    if (error || !status) {
        return (
            <div className="max-w-xl mx-auto mt-16 p-6 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-600 text-sm flex items-start gap-3">
                <AlertTriangle size={20} className="shrink-0" />
                <div>
                    <p className="font-semibold">Impossible de charger votre parcours de provisioning.</p>
                    <button onClick={() => void refetch()} className="mt-2 underline text-xs">Réessayer</button>
                </div>
            </div>
        );
    }

    const currentStep = status.step ?? 0;
    const isRejected = String(status.status).toUpperCase() === 'REJECTED';

    return (
        <div className="max-w-2xl mx-auto py-12 px-4">
            <div className="text-center mb-10">
                <h1 className="font-serif text-3xl font-bold mb-2">Activation de votre espace artiste</h1>
                <p className="text-foreground/50 text-sm">{status.stepLabel || status.message}</p>
            </div>

            {/* Stepper */}
            <ol className="relative mb-10">
                {STEPS.map((s, i) => {
                    const done = i < currentStep;
                    const active = i === currentStep;
                    const Icon = s.icon;
                    return (
                        <li key={s.key} className="flex items-start gap-4 pb-6 last:pb-0 relative">
                            {i < STEPS.length - 1 && (
                                <span className={`absolute left-[19px] top-10 bottom-0 w-0.5 ${done ? 'bg-accent' : 'bg-foreground/10'}`} />
                            )}
                            <span className={`relative z-10 grid place-items-center w-10 h-10 rounded-full border-2 shrink-0
                                ${done ? 'bg-accent border-accent text-white'
                                    : active ? 'border-accent text-accent bg-accent/10'
                                    : 'border-foreground/15 text-foreground/30'}`}>
                                {done ? <CheckCircle2 size={18} /> : <Icon size={18} />}
                            </span>
                            <div className="pt-2">
                                <p className={`text-sm font-semibold ${active ? 'text-foreground' : done ? 'text-foreground/70' : 'text-foreground/40'}`}>
                                    {s.label}
                                </p>
                                {active && <p className="text-xs text-foreground/45 mt-0.5">Étape en cours</p>}
                            </div>
                        </li>
                    );
                })}
            </ol>

            {/* Panneau d'action contextuel */}
            <div className="rounded-2xl border border-foreground/10 p-6 bg-foreground/[0.02]">
                {isRejected ? (
                    <RejectedPanel />
                ) : status.canSubmitBusinessActor ? (
                    <BecomeBusinessActorForm />
                ) : status.canCreateOrganization ? (
                    <CreateOrganizationForm />
                ) : String(status.status).toUpperCase() === 'PENDING_EMAIL' ? (
                    <WaitPanel
                        icon={Mail}
                        title="Vérifiez votre adresse e-mail"
                        text="Un e-mail de vérification vous a été envoyé. Cliquez sur le lien, puis actualisez cette page."
                        onRefresh={() => void refetch()}
                        refreshing={isFetching}
                    />
                ) : String(status.status).toUpperCase() === 'ACTIVE' ? (
                    <ActivePanel onActive={onActive} />
                ) : (
                    <WaitPanel
                        icon={ShieldCheck}
                        title="En attente de validation par un administrateur"
                        text={status.stepLabel || 'Votre demande est en cours d’examen. Vous serez activé après approbation.'}
                        onRefresh={() => void refetch()}
                        refreshing={isFetching}
                    />
                )}
            </div>
        </div>
    );
}

/* ─────────────────────────  Devenir Business Actor  ───────────────────────── */
function BecomeBusinessActorForm() {
    const mutation = useBecomeBusinessActor();
    const [form, setForm] = useState<BecomeBusinessActorRequest>({ name: '' });

    const set = (k: keyof BecomeBusinessActorRequest) => (e: React.ChangeEvent<HTMLInputElement>) =>
        setForm((f) => ({ ...f, [k]: e.target.value }));

    const submit = async () => {
        if (!form.name.trim()) return;
        try {
            await mutation.mutateAsync({ ...form, name: form.name.trim() });
            toast.success('Profil Business Actor soumis', 'En attente de validation par un administrateur.');
        } catch (err) {
            toast.error(err, 'Devenir Business Actor');
        }
    };

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-2">
                <BadgeCheck className="text-accent" size={20} />
                <h2 className="font-serif text-lg font-bold">Devenir Business Actor</h2>
            </div>
            <p className="text-sm text-foreground/60">
                Renseignez votre identité commerciale. Après soumission, un administrateur validera votre profil.
            </p>

            <Field label="Nom commercial *" value={form.name} onChange={set('name')} placeholder="Galerie John Art" />
            <div className="grid sm:grid-cols-2 gap-3">
                <Field label="NIU" value={form.niu ?? ''} onChange={set('niu')} placeholder="P123456789" />
                <Field label="Registre de commerce" value={form.tradeRegistryNumber ?? ''} onChange={set('tradeRegistryNumber')} placeholder="RC/DLA/2024/B/123" />
                <Field label="Téléphone" value={form.contactPhone ?? ''} onChange={set('contactPhone')} placeholder="+237 6 00 00 00 00" />
                <Field label="Site web" value={form.website ?? ''} onChange={set('website')} placeholder="https://…" />
            </div>
            <Field label="Adresse professionnelle" value={form.businessAddress ?? ''} onChange={set('businessAddress')} placeholder="Douala, Cameroun" />
            <Field label="Profil / activité" value={form.businessProfile ?? ''} onChange={set('businessProfile')} placeholder="Peintre contemporain" />

            <button
                onClick={() => void submit()}
                disabled={mutation.isPending || !form.name.trim()}
                className="w-full mt-2 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-accent text-white text-xs uppercase tracking-widest font-bold hover:bg-accent/90 disabled:opacity-50"
            >
                {mutation.isPending && <Loader2 size={14} className="animate-spin" />}
                Soumettre mon profil
            </button>
        </div>
    );
}

/* ─────────────────────────  Créer l'organisation  ───────────────────────── */
function CreateOrganizationForm() {
    const mutation = useCreateOrganization();
    const [form, setForm] = useState<CreateArtistOrganizationRequest>({ name: '' });

    const set = (k: keyof CreateArtistOrganizationRequest) => (e: React.ChangeEvent<HTMLInputElement>) =>
        setForm((f) => ({ ...f, [k]: e.target.value }));

    const submit = async () => {
        if (!form.name.trim()) return;
        try {
            await mutation.mutateAsync({ ...form, name: form.name.trim() });
            toast.success('Organisation créée', 'En attente de validation par un administrateur.');
        } catch (err) {
            toast.error(err, 'Créer mon organisation');
        }
    };

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-2">
                <Building2 className="text-accent" size={20} />
                <h2 className="font-serif text-lg font-bold">Créer mon organisation</h2>
            </div>
            <p className="text-sm text-foreground/60">
                Votre profil Business Actor est approuvé. Créez votre organisation dans votre espace ; elle sera activée après validation admin.
            </p>

            <Field label="Nom de l'organisation *" value={form.name} onChange={set('name')} placeholder="Galerie John Art" />
            <Field label="Raison sociale" value={form.longName ?? ''} onChange={set('longName')} placeholder="Galerie John Art SARL" />

            <button
                onClick={() => void submit()}
                disabled={mutation.isPending || !form.name.trim()}
                className="w-full mt-2 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-accent text-white text-xs uppercase tracking-widest font-bold hover:bg-accent/90 disabled:opacity-50"
            >
                {mutation.isPending && <Loader2 size={14} className="animate-spin" />}
                Créer mon organisation
            </button>
        </div>
    );
}

/* ─────────────────────────  Panneaux d'attente / états  ───────────────────────── */
function WaitPanel({ icon: Icon, title, text, onRefresh, refreshing }: {
    icon: React.ComponentType<{ size?: number; className?: string }>;
    title: string; text: string; onRefresh: () => void; refreshing: boolean;
}) {
    return (
        <div className="flex flex-col items-center text-center gap-3 py-4">
            <Icon size={40} className="text-accent" />
            <h2 className="font-serif text-lg font-bold">{title}</h2>
            <p className="text-sm text-foreground/60 max-w-md">{text}</p>
            <button
                onClick={onRefresh}
                disabled={refreshing}
                className="mt-2 inline-flex items-center gap-2 px-4 py-2.5 border border-foreground/20 rounded-full text-xs uppercase tracking-widest font-bold hover:border-accent"
            >
                <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
                Actualiser mon statut
            </button>
        </div>
    );
}

function RejectedPanel() {
    return (
        <div className="flex flex-col items-center text-center gap-3 py-4">
            <AlertTriangle size={40} className="text-rose-500" />
            <h2 className="font-serif text-lg font-bold">Demande rejetée</h2>
            <p className="text-sm text-foreground/60 max-w-md">
                Votre demande a été rejetée par un administrateur. Contactez le support pour plus d&apos;informations.
            </p>
        </div>
    );
}

function ActivePanel({ onActive }: { onActive?: () => void }) {
    return (
        <div className="flex flex-col items-center text-center gap-3 py-4">
            <CheckCircle2 size={40} className="text-emerald-500" />
            <h2 className="font-serif text-lg font-bold">Votre espace est actif</h2>
            <p className="text-sm text-foreground/60">Vous pouvez accéder à votre tableau de bord.</p>
            {onActive && (
                <button onClick={onActive} className="mt-2 px-6 py-3 rounded-full bg-accent text-white text-xs uppercase tracking-widest font-bold hover:bg-accent/90">
                    Accéder au dashboard
                </button>
            )}
        </div>
    );
}

/* ─────────────────────────  Champ réutilisable  ───────────────────────── */
function Field({ label, value, onChange, placeholder }: {
    label: string; value: string; placeholder?: string;
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}) {
    return (
        <div>
            <label className="text-[10px] uppercase tracking-widest font-bold text-foreground/40">{label}</label>
            <input
                value={value}
                onChange={onChange}
                placeholder={placeholder}
                className="mt-1 w-full bg-foreground/5 border border-foreground/10 rounded-xl px-4 py-3 text-sm outline-none focus:border-accent"
            />
        </div>
    );
}
