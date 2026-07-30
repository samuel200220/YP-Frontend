import { getTranslations } from "next-intl/server";
import { Shield, FileText, Scale, Cpu, ShoppingBag, Award, CheckCircle } from "lucide-react";

export async function generateMetadata() {
  return {
    title: "Conditions Générales d'Utilisation | YowPainter",
    description: "Conditions Générales d'Utilisation et de Services YowPainter (YWP-LEGAL-TOU-ENFR-1.0). Yowyob Inc. Ltd.",
  };
}

export default async function TermsPage() {
  return (
    <div className="max-w-[1200px] mx-auto px-6 py-16 sm:py-24">
      {/* Header Document Badge */}
      <div className="mb-12 p-8 rounded-3xl bg-foreground/[0.03] border border-foreground/10 backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-accent/10 text-accent uppercase tracking-widest">
            <Shield className="w-3.5 h-3.5" /> Published Beta v1.0
          </span>
          <span className="text-xs text-foreground/50 font-mono">
            Code: YWP-LEGAL-TOU-ENFR-1.0 | 25 Juillet 2026
          </span>
        </div>
        
        <h1 className="font-serif text-4xl sm:text-6xl font-light mb-4">
          Conditions Générales <br />
          <span className="italic font-normal text-accent">d’Utilisation & de Services</span>
        </h1>
        <p className="text-foreground/60 text-lg font-light max-w-2xl">
          Terms of Use and Services applicable to the YowPainter gallery, creative studio, shop, and cultural events.
        </p>

        <div className="mt-6 pt-6 border-t border-foreground/10 flex flex-wrap items-center gap-6 text-xs text-foreground/50">
          <div><strong className="text-foreground">Éditeur:</strong> Yowyob Inc. Ltd</div>
          <div><strong className="text-foreground">Système:</strong> YowPainter (A YOWYOB SYSTEM)</div>
          <div><strong className="text-foreground">Portée:</strong> Écosystème complet YowPainter</div>
        </div>
      </div>

      {/* Grid of Sections */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-12">
        {/* Navigation / Sommaire Flottant */}
        <aside className="md:col-span-4 space-y-4">
          <div className="sticky top-28 p-6 rounded-2xl bg-foreground/[0.02] border border-foreground/5 space-y-3">
            <h3 className="font-serif text-lg font-medium mb-2 flex items-center gap-2">
              <FileText className="w-4 h-4 text-accent" /> Sommaire
            </h3>
            <ul className="space-y-2 text-xs text-foreground/70">
              <li><a href="#art1" className="hover:text-accent transition-colors">1. Objet & Architecture Fédérée</a></li>
              <li><a href="#art2" className="hover:text-accent transition-colors">2. Inscription & Statut Artiste (KYC)</a></li>
              <li><a href="#art3" className="hover:text-accent transition-colors">3. Atelier & Assistance Algorithmique (IA)</a></li>
              <li><a href="#art4" className="hover:text-accent transition-colors">4. Boutique, Vente & Commissions</a></li>
              <li><a href="#art5" className="hover:text-accent transition-colors">5. Billetterie Événements & QR Code</a></li>
              <li><a href="#art6" className="hover:text-accent transition-colors">6. Propriété Intellectuelle & Modération</a></li>
              <li><a href="#art7" className="hover:text-accent transition-colors">7. Responsabilités & Droit Applicable</a></li>
            </ul>
          </div>
        </aside>

        {/* Corps des Articles */}
        <main className="md:col-span-8 space-y-12 text-foreground/80 leading-relaxed font-light">
          
          <section id="art1" className="space-y-4 p-8 rounded-2xl border border-foreground/5 hover:border-foreground/15 transition-all">
            <h2 className="font-serif text-2xl font-normal text-foreground flex items-center gap-3">
              <span className="text-accent text-sm font-sans font-bold">01</span> Objet & Architecture Fédérée Yowyob
            </h2>
            <p>
              Les présentes Conditions Générales régissent l’accès et l’utilisation de la plateforme <strong>YowPainter</strong>, éditée par <strong>Yowyob Inc. Ltd</strong>. YowPainter est un composant de l'architecture fédérée Yowyob, qui intègre le portail public, le Village des Artistes, l'Atelier numérique créatif, la boutique Fine Art et la billetterie d'événements.
            </p>
            <p className="text-xs text-foreground/60 bg-accent/5 p-4 rounded-xl border border-accent/10">
              <strong>Absence d’affiliation Google :</strong> Bien que YowPainter puisse utiliser des technologies web standards et des moteurs externes pour l'indexation, la plateforme est un système indépendant Yowyob et n'est affiliée à aucun tiers non expressément cité.
            </p>
          </section>

          <section id="art2" className="space-y-4 p-8 rounded-2xl border border-foreground/5 hover:border-foreground/15 transition-all">
            <h2 className="font-serif text-2xl font-normal text-foreground flex items-center gap-3">
              <span className="text-accent text-sm font-sans font-bold">02</span> Inscription, Validation Artiste & Procédure KYC
            </h2>
            <p>
              L'accès à la plateforme en tant que collectionneur ou artiste nécessite la création d'un compte unique Yowyob SSO. 
            </p>
            <p>
              L’obtention du statut <strong>Artiste Validé</strong> est soumise à la vérification d'identité (KYC), à la création d'une organisation dédiée dans le Kernel Core et à l’approbation de la gouvernance administrative. Yowyob se réserve le droit d’exiger tout document justificatif afin de prévenir l'usurpation d'identité et la fraude.
            </p>
          </section>

          <section id="art3" className="space-y-4 p-8 rounded-2xl border border-foreground/5 hover:border-foreground/15 transition-all">
            <h2 className="font-serif text-2xl font-normal text-foreground flex items-center gap-3">
              <span className="text-accent text-sm font-sans font-bold">03</span> Atelier Numérique & Assistance Algorithmique (IA)
            </h2>
            <p>
              L’Atelier numérique met à disposition des artistes des fiches techniques, des roadmaps pédagogiques et des outils d'assistance algorithmique (Intelligence Artificielle).
            </p>
            <ul className="list-disc pl-5 space-y-2 text-sm text-foreground/70">
              <li><strong>Droits sur les Prompts & Visuels :</strong> L’artiste conserve l'intégralité des droits sur ses prompts, images de référence et jeux de données personnels.</li>
              <li><strong>Confidentialité des travaux :</strong> Les créations et brouillons générés dans l'Atelier restent strictement privés et ne sont pas réutilisés pour l'entraînement de modèles publics sans consentement formel.</li>
            </ul>
          </section>

          <section id="art4" className="space-y-4 p-8 rounded-2xl border border-foreground/5 hover:border-foreground/15 transition-all">
            <h2 className="font-serif text-2xl font-normal text-foreground flex items-center gap-3">
              <span className="text-accent text-sm font-sans font-bold">04</span> Ventes, Transparence, Commissions & Reversements
            </h2>
            <p>
              Les ventes s'effectuent directement entre l'artiste (vendeur) et le collectionneur (acheteur). Yowyob intervient en qualité de tiers de confiance et facilitateur technique via son module Kernel Billing.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 my-4">
              <div className="p-4 rounded-xl bg-foreground/[0.03] border border-foreground/5">
                <h4 className="font-medium text-sm text-foreground mb-1">Authenticité & Provenance</h4>
                <p className="text-xs text-foreground/60">Chaque œuvre physique ou numérique doit être garantie authentique par l'artiste (certificats et numérotation d'édition).</p>
              </div>
              <div className="p-4 rounded-xl bg-foreground/[0.03] border border-foreground/5">
                <h4 className="font-medium text-sm text-foreground mb-1">Portefeuille & Payouts</h4>
                <p className="text-xs text-foreground/60">Les gains sont crédités sur le portefeuille YowPainter de l'artiste après déduction des commissions de plateforme et frais de livraison.</p>
              </div>
            </div>
          </section>

          <section id="art5" className="space-y-4 p-8 rounded-2xl border border-foreground/5 hover:border-foreground/15 transition-all">
            <h2 className="font-serif text-2xl font-normal text-foreground flex items-center gap-3">
              <span className="text-accent text-sm font-sans font-bold">05</span> Événements & Billetterie QR Code
            </h2>
            <p>
              YowPainter permet l'exposition et la réservation de billets pour des vernissages, ateliers ou ventes aux enchères. 
              Les billets générés comportent un QR code unique pour le contrôle d'accès en lieu physique. Tout billet est individuel, nominatif et non modifiable après confirmation du paiement.
            </p>
          </section>

          <section id="art6" className="space-y-4 p-8 rounded-2xl border border-foreground/5 hover:border-foreground/15 transition-all">
            <h2 className="font-serif text-2xl font-normal text-foreground flex items-center gap-3">
              <span className="text-accent text-sm font-sans font-bold">06</span> Propriété Intellectuelle, Licence & Modération
            </h2>
            <p>
              L’artiste concède à Yowyob une licence non exclusive, mondiale et gratuite d'affichage de ses œuvres à des fins de promotion, d’indexation et de mise en avant sur la galerie.
              Yowyob applique une politique stricte de modération contre les contenus illicites, contrefaits ou portant atteinte au droit à l'image et aux sensibilités culturelles.
            </p>
          </section>

          <section id="art7" className="space-y-4 p-8 rounded-2xl border border-foreground/5 hover:border-foreground/15 transition-all">
            <h2 className="font-serif text-2xl font-normal text-foreground flex items-center gap-3">
              <span className="text-accent text-sm font-sans font-bold">07</span> Responsabilités & Droit Applicable
            </h2>
            <p>
              Les présentes conditions sont régies par les lois applicables au siège social de <strong>Yowyob Inc. Ltd</strong> et les réglementations du commerce électronique international. Tout litige relatif à l’interprétation ou à l’exécution des présentes sera soumis à la compétence des juridictions compétentes.
            </p>
          </section>

        </main>
      </div>
    </div>
  );
}
