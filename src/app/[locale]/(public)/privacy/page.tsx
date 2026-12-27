import { ShieldCheck, Lock, Eye, Database, UserCheck, Server, KeyRound } from "lucide-react";

export async function generateMetadata() {
  return {
    title: "Confidentialité & Protection des Données | YowPainter",
    description: "Notice de Confidentialité et de Protection des Données Personnelles (YWP-LEGAL-PRIV-ENFR-1.0). Yowyob Inc. Ltd.",
  };
}

export default async function PrivacyPage() {
  return (
    <div className="max-w-[1200px] mx-auto px-6 py-16 sm:py-24">
      {/* Document Header */}
      <div className="mb-12 p-8 rounded-3xl bg-foreground/[0.03] border border-foreground/10 backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">
            <ShieldCheck className="w-3.5 h-3.5" /> Conformité RGPD / Privacy
          </span>
          <span className="text-xs text-foreground/50 font-mono">
            Code: YWP-LEGAL-PRIV-ENFR-1.0 | 25 Juillet 2026
          </span>
        </div>
        
        <h1 className="font-serif text-4xl sm:text-6xl font-light mb-4">
          Notice de Confidentialité <br />
          <span className="italic font-normal text-accent">& Protection des Données Personnelles</span>
        </h1>
        <p className="text-foreground/60 text-lg font-light max-w-2xl">
          Privacy and Personal Data Protection Notice applicable to YowPainter accounts, creation, exhibition, shop, and cultural events.
        </p>

        <div className="mt-6 pt-6 border-t border-foreground/10 flex flex-wrap items-center gap-6 text-xs text-foreground/50">
          <div><strong className="text-foreground">Responsable de Traitement:</strong> Yowyob Inc. Ltd</div>
          <div><strong className="text-foreground">DPO / Contact:</strong> privacy@yowyob.com</div>
          <div><strong className="text-foreground">Version:</strong> 1.0 (Bêta Publiée)</div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-12">
        {/* Navigation */}
        <aside className="md:col-span-4 space-y-4">
          <div className="sticky top-28 p-6 rounded-2xl bg-foreground/[0.02] border border-foreground/5 space-y-3">
            <h3 className="font-serif text-lg font-medium mb-2 flex items-center gap-2">
              <Lock className="w-4 h-4 text-accent" /> Plan de la Notice
            </h3>
            <ul className="space-y-2 text-xs text-foreground/70">
              <li><a href="#priv1" className="hover:text-accent transition-colors">1. Responsable & Architecture Fédérée</a></li>
              <li><a href="#priv2" className="hover:text-accent transition-colors">2. Données Collectées (Comptes, KYC, Paiement)</a></li>
              <li><a href="#priv3" className="hover:text-accent transition-colors">3. Télémétrie Atelier & IA Créative</a></li>
              <li><a href="#priv4" className="hover:text-accent transition-colors">4. Destinataires & Transferts Sécurisés</a></li>
              <li><a href="#priv5" className="hover:text-accent transition-colors">5. Conservation & Droits des Personnes</a></li>
            </ul>
          </div>
        </aside>

        {/* Core Content */}
        <main className="md:col-span-8 space-y-12 text-foreground/80 leading-relaxed font-light">
          
          <section id="priv1" className="space-y-4 p-8 rounded-2xl border border-foreground/5 hover:border-foreground/15 transition-all">
            <h2 className="font-serif text-2xl font-normal text-foreground flex items-center gap-3">
              <span className="text-accent text-sm font-sans font-bold">01</span> Responsable de Traitement & Périmètre
            </h2>
            <p>
              Le responsable du traitement des données personnelles sur YowPainter est <strong>Yowyob Inc. Ltd</strong>. Le traitement s'inscrit dans l'architecture fédérée du système Yowyob, garantissant la protection des données des collectionneurs, artistes et visiteurs.
            </p>
          </section>

          <section id="priv2" className="space-y-4 p-8 rounded-2xl border border-foreground/5 hover:border-foreground/15 transition-all">
            <h2 className="font-serif text-2xl font-normal text-foreground flex items-center gap-3">
              <span className="text-accent text-sm font-sans font-bold">02</span> Catégories de Données Traitées
            </h2>
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-foreground/[0.03] border border-foreground/5">
                <h4 className="font-medium text-sm text-foreground flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-accent" /> Données d'Identité & Compte SSO
                </h4>
                <p className="text-xs text-foreground/60 mt-1">Nom, prénom, email, rôle (Artiste/Collectionneur), photo de profil et jetons d'authentification Yowyob SSO.</p>
              </div>

              <div className="p-4 rounded-xl bg-foreground/[0.03] border border-foreground/5">
                <h4 className="font-medium text-sm text-foreground flex items-center gap-2">
                  <Database className="w-4 h-4 text-accent" /> Données Financières, KYC & Commandes
                </h4>
                <p className="text-xs text-foreground/60 mt-1">Historique d'achats, adresse de livraison, numéro Mobile Money pour reversements et documents KYC pour validation d'organisation artiste.</p>
              </div>

              <div className="p-4 rounded-xl bg-foreground/[0.03] border border-foreground/5">
                <h4 className="font-medium text-sm text-foreground flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-accent" /> Billetterie & QR Codes d'Événements
                </h4>
                <p className="text-xs text-foreground/60 mt-1">Données de réservation, heure d'émargement et signature cryptographique des billets scannés.</p>
              </div>
            </div>
          </section>

          <section id="priv3" className="space-y-4 p-8 rounded-2xl border border-foreground/5 hover:border-foreground/15 transition-all">
            <h2 className="font-serif text-2xl font-normal text-foreground flex items-center gap-3">
              <span className="text-accent text-sm font-sans font-bold">03</span> Télémétrie d'Atelier & Intelligence Artificielle
            </h2>
            <p>
              Afin de fournir des fonctionnalités de sauvegarde automatique et d'assistance créative, l'Atelier collecte des métriques d'utilisation du canevas et des outils d'IA.
            </p>
            <p className="text-xs text-foreground/60 bg-emerald-500/5 p-4 rounded-xl border border-emerald-500/10">
              <strong>Garantie de Confidentialité :</strong> Vos brouillons, prompts créatifs et calques de travail privés ne sont jamais partagés publiquement ni utilisés pour l'entraînement d'IA tiers sans votre accord explicite.
            </p>
          </section>

          <section id="priv4" className="space-y-4 p-8 rounded-2xl border border-foreground/5 hover:border-foreground/15 transition-all">
            <h2 className="font-serif text-2xl font-normal text-foreground flex items-center gap-3">
              <span className="text-accent text-sm font-sans font-bold">04</span> Destinataires & Sécurité du Cloud Yowyob
            </h2>
            <p>
              Vos données sont hébergées sur l'infrastructure sécurisée du Cloud Yowyob (chiffrement TLS 1.3 au transit et AES-256 au repos). Les seuls destinataires externes sont les prestataires de paiements agréés (Kernel Billing, Mobile Money/Stripe) pour l'exécution exclusive des transactions.
            </p>
          </section>

          <section id="priv5" className="space-y-4 p-8 rounded-2xl border border-foreground/5 hover:border-foreground/15 transition-all">
            <h2 className="font-serif text-2xl font-normal text-foreground flex items-center gap-3">
              <span className="text-accent text-sm font-sans font-bold">05</span> Conservation & Exercice de vos Droits
            </h2>
            <p>
              Conformément à la réglementation sur la protection des données (RGPD), vous disposez des droits d'accès, de rectification, de portabilité, d'opposition et de suppression de vos données personnelles.
            </p>
            <p className="text-sm">
              Pour exercer vos droits, adressez votre demande à <strong>privacy@yowyob.com</strong>. Toute demande sera traitée sous 30 jours maximum.
            </p>
          </section>

        </main>
      </div>
    </div>
  );
}
