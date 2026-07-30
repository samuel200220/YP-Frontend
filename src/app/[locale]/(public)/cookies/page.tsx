import { Cookie, Settings, Eye, ToggleRight, Check, HardDrive, Smartphone } from "lucide-react";

export async function generateMetadata() {
  return {
    title: "Notice Cookies & Publicité | YowPainter",
    description: "Notice relative aux Cookies, Traceurs et à la Publicité (YWP-LEGAL-COOKIES-ENFR-1.0). Yowyob Inc. Ltd.",
  };
}

export default async function CookiesPage() {
  return (
    <div className="max-w-[1200px] mx-auto px-6 py-16 sm:py-24">
      {/* Header Badge */}
      <div className="mb-12 p-8 rounded-3xl bg-foreground/[0.03] border border-foreground/10 backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 uppercase tracking-widest">
            <Cookie className="w-3.5 h-3.5" /> Gestion des Traceurs
          </span>
          <span className="text-xs text-foreground/50 font-mono">
            Code: YWP-LEGAL-COOKIES-ENFR-1.0 | 25 Juillet 2026
          </span>
        </div>
        
        <h1 className="font-serif text-4xl sm:text-6xl font-light mb-4">
          Notice relative aux Cookies, <br />
          <span className="italic font-normal text-accent">Traceurs & à la Publicité</span>
        </h1>
        <p className="text-foreground/60 text-lg font-light max-w-2xl">
          Technologies applicable to the YowPainter gallery, Studio, Fine Art shop, and cultural events.
        </p>

        <div className="mt-6 pt-6 border-t border-foreground/10 flex flex-wrap items-center gap-6 text-xs text-foreground/50">
          <div><strong className="text-foreground">Éditeur:</strong> Yowyob Inc. Ltd</div>
          <div><strong className="text-foreground">Politique de données:</strong> Absence de vente de données ("No Sale")</div>
          <div><strong className="text-foreground">Signaux pris en compte:</strong> GPC (Global Privacy Control) & DNT</div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-12">
        {/* Navigation */}
        <aside className="md:col-span-4 space-y-4">
          <div className="sticky top-28 p-6 rounded-2xl bg-foreground/[0.02] border border-foreground/5 space-y-3">
            <h3 className="font-serif text-lg font-medium mb-2 flex items-center gap-2">
              <Settings className="w-4 h-4 text-accent" /> Table des Matières
            </h3>
            <ul className="space-y-2 text-xs text-foreground/70">
              <li><a href="#cook1" className="hover:text-accent transition-colors">1. Technologies Utilisées & Stockage Local</a></li>
              <li><a href="#cook2" className="hover:text-accent transition-colors">2. Classification des Traceurs</a></li>
              <li><a href="#cook3" className="hover:text-accent transition-colors">3. Utilisation dans l'Atelier (PWA & Offline)</a></li>
              <li><a href="#cook4" className="hover:text-accent transition-colors">4. Publicité, Affiliation & Liens Mesurés</a></li>
              <li><a href="#cook5" className="hover:text-accent transition-colors">5. Gestion du Consentement & Signaux GPC</a></li>
            </ul>
          </div>
        </aside>

        {/* Main Content */}
        <main className="md:col-span-8 space-y-12 text-foreground/80 leading-relaxed font-light">
          
          <section id="cook1" className="space-y-4 p-8 rounded-2xl border border-foreground/5 hover:border-foreground/15 transition-all">
            <h2 className="font-serif text-2xl font-normal text-foreground flex items-center gap-3">
              <span className="text-accent text-sm font-sans font-bold">01</span> Technologies Utilisées & Stockage Local
            </h2>
            <p>
              YowPainter utilise des cookies HTTP ainsi que le stockage HTML5 (`localStorage`, `sessionStorage` et `IndexedDB`). 
              Ces technologies permettent de maintenir votre session connectée via le jeton `ksm_token` et de garantir une navigation fluide.
            </p>
          </section>

          <section id="cook2" className="space-y-4 p-8 rounded-2xl border border-foreground/5 hover:border-foreground/15 transition-all">
            <h2 className="font-serif text-2xl font-normal text-foreground flex items-center gap-3">
              <span className="text-accent text-sm font-sans font-bold">02</span> Classification des Traceurs
            </h2>
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-foreground/[0.03] border border-foreground/5">
                <div className="flex items-center justify-between mb-1">
                  <h4 className="font-medium text-sm text-foreground">1. Strictly Necessary (Strictement Nécessaires)</h4>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-accent">Toujours Actifs</span>
                </div>
                <p className="text-xs text-foreground/60">Authentification SSO, sécurité CSRF, panier d'achat et jetons de session.</p>
              </div>

              <div className="p-4 rounded-xl bg-foreground/[0.03] border border-foreground/5">
                <div className="flex items-center justify-between mb-1">
                  <h4 className="font-medium text-sm text-foreground">2. Preferences & Functional (Préférences)</h4>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-foreground/40">Soumis au consentement</span>
                </div>
                <p className="text-xs text-foreground/60">Langue préférée (next-intl FR/EN), thème clair/sombre, filtres de recherche enregistrés.</p>
              </div>

              <div className="p-4 rounded-xl bg-foreground/[0.03] border border-foreground/5">
                <div className="flex items-center justify-between mb-1">
                  <h4 className="font-medium text-sm text-foreground">3. Audience & Performance (Analytics)</h4>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-foreground/40">Soumis au consentement</span>
                </div>
                <p className="text-xs text-foreground/60">Mesures d'audience anonymisées, vitesse de chargement des œuvres et télémétrie d'erreur.</p>
              </div>

              <div className="p-4 rounded-xl bg-foreground/[0.03] border border-foreground/5">
                <div className="flex items-center justify-between mb-1">
                  <h4 className="font-medium text-sm text-foreground">4. Advertising & Retargeting (Publicité)</h4>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-foreground/40">Soumis au consentement</span>
                </div>
                <p className="text-xs text-foreground/60">Suivi des campagnes de promotion des œuvres et attribution d'achats pour les artistes partenaires.</p>
              </div>
            </div>
          </section>

          <section id="cook3" className="space-y-4 p-8 rounded-2xl border border-foreground/5 hover:border-foreground/15 transition-all">
            <h2 className="font-serif text-2xl font-normal text-foreground flex items-center gap-3">
              <span className="text-accent text-sm font-sans font-bold">03</span> Stockage de l'Atelier & Mode Hors Ligne (PWA)
            </h2>
            <p className="flex items-start gap-3">
              <HardDrive className="w-5 h-5 text-accent shrink-0 mt-0.5" />
              <span>
                L'Atelier numérique utilise la technologie `IndexedDB` pour vous permettre de travailler sur vos créations même en cas d'interruption internet. Ces données restent hébergées localement sur votre terminal et ne sont synchronisées qu’à votre demande.
              </span>
            </p>
          </section>

          <section id="cook4" className="space-y-4 p-8 rounded-2xl border border-foreground/5 hover:border-foreground/15 transition-all">
            <h2 className="font-serif text-2xl font-normal text-foreground flex items-center gap-3">
              <span className="text-accent text-sm font-sans font-bold">04</span> Absence de Vente de Données ("No Sale")
            </h2>
            <p>
              Yowyob Inc. Ltd applique un principe strict : <strong>aucune donnée personnelle ou comportementale collectée par le biais de traceurs n'est revendue à des tiers</strong>.
            </p>
          </section>

          <section id="cook5" className="space-y-4 p-8 rounded-2xl border border-foreground/5 hover:border-foreground/15 transition-all">
            <h2 className="font-serif text-2xl font-normal text-foreground flex items-center gap-3">
              <span className="text-accent text-sm font-sans font-bold">05</span> Gestion du Consentement & Signaux Navigateurs
            </h2>
            <p>
              Vous pouvez à tout moment modifier ou retirer votre consentement via la bannière de préférence en bas d'écran. 
              YowPainter prend en compte automatiquement les signaux <strong>Global Privacy Control (GPC)</strong> et <strong>Do Not Track (DNT)</strong> envoyés par votre navigateur web.
            </p>
          </section>

        </main>
      </div>
    </div>
  );
}
