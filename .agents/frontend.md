# Journal des modifications du frontend

# Audit du 2026-12-23 — migration KSM et gouvernance artiste

## Agent
Copilot SDK dans VS Code

## Sujet
Frontend — provisioning artiste et gouvernance administrateur

## Tâches réalisées
- Résolution des conflits de fusion entre `feat/migration-atelier` et
  `feature/comments-Tagatsing`.
- Conservation du contrôle de provisioning KSM dans le tableau de bord artiste
  et de l'onglet `FicheManager` pour les artistes actifs.
- Conservation des vues de gouvernance Business Actor et organisation, avec
  ajout d'une liste de tous les peintres et d'une suppression avec confirmation.
- Intégration du panneau de commentaires réels dans `PostModal`, du bouton
  panier avec le bouton J'aime, et du flux de paiement Yowyob du checkout.
- Fusion des traductions `FicheManager` et `RateApp` dans les locales française,
  anglaise et allemande.
- Suppression de l'ancien modal d'approbation MFA et de ses hooks associés.

## Décisions et résultats
- Le pipeline courant est l'approbation du Business Actor, puis de
  l'organisation ; l'ancien flux MFA n'est pas réintroduit.
- La suppression définitive des peintres reste indépendante de la gouvernance
  et passe par `GET /api/admin/tenants` et
  `DELETE /api/admin/artists/{id}`.
- Les fichiers résolus ont été ajoutés à l'index Git. Aucun commit n'a été créé.

## Validations effectuées
- `npx tsc --noEmit` : réussi.
- ESLint ciblé sur la gestion des peintres, `AdminShell`, `ShopArticleCard`, le
  service et les types : réussi.
- Les trois fichiers de traduction JSON ont été parsés avec succès.
- `npm run build` : compilation et vérification TypeScript réussies, puis
  génération statique interrompue après des délais d'attente sur les appels au
  backend distant, notamment lors de la génération de `/en/actualites`.

## Points restant à traiter
- Le lint des versions fusionnées de `artdashboard/page.tsx`,
  `checkout/page.tsx` et `PostModal.tsx` signale encore des erreurs
  (notamment `any` explicites et règles React Hooks).
- Relancer le build statique avec le backend distant disponible ou adapter la
  génération des pages publiques qui dépendent de ces appels réseau.

## Fichiers concernés
- `messages/de.json`
- `messages/en.json`
- `messages/fr.json`
- `src/app/[locale]/(dashboard)/admin/artists/page.tsx`
- `src/app/[locale]/(dashboard)/artdashboard/page.tsx`
- `src/app/[locale]/(public)/checkout/page.tsx`
- `src/components/admin/AdminShell.tsx`
- `src/components/admin/ArtistApprovalModal.tsx` (supprimé)
- `src/components/artdashboard/PostModal.tsx`
- `src/components/shop/ShopArticleCard.tsx`
- `src/services/admin/artist.service.ts`
- `src/types/admin.ts`

# Audit du 2026-12-23 — structure du dossier agents

## Agent
Copilot SDK dans VS Code

## Sujet
Documentation agents du frontend

## Tâches réalisées
- Déplacement du journal dans `.agents/frontend.md`.
- Mise à jour de `.agents/README.md` pour documenter une structure plate, sans
  sous-dossiers `backend/` ou `frontend/`.

## Décisions et résultats
- Les journaux sont conservés directement à la racine de `.agents/`, un fichier
  par sujet.

## Validations effectuées
- Vérification de l'arborescence et des chemins des journaux.

## Points restant à traiter
- Aucun.

## Fichiers concernés
- `.agents/README.md`
- `.agents/frontend.md`
