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

# Audit du 2026-12-23 — smoke test du site

## Agent
Copilot SDK dans VS Code

## Sujet
Frontend — vérification locale du site après la fusion KSM

## Tâches réalisées
- Vérification dans le navigateur des pages d'accueil, atelier, galerie,
  boutique, tableau de bord admin et modération.
- Connexion locale avec le compte admin de démonstration et contrôle des
  requêtes API.

## Décisions et résultats
- Les routes frontend testées répondent en HTTP 200.
- Le backend initialement branché sur le port 8090 appartenait au dépôt voisin
  `yow-painter/backend`, pas à `YP-backend`; les routes KSM attendues et les
  témoignages publics y répondaient 404.
- Après accord de l'utilisateur, ce backend a été arrêté pour tester `YP-backend`.
  Celui-ci n'a pas démarré à cause de migrations Liquibase manquantes; le port
  8090 est donc actuellement sans backend.

## Validations effectuées
- Connexion admin : `POST /api/auth/login` répond 200 sur l'ancien backend.
- Les pages frontend testées répondent 200; le rendu de la modération avec
  l'ancien backend échoue sur les routes KSM 404.
- Le test complet backend a compilé après les correctifs, mais échoue avec
  16 échecs et 4 erreurs sur 308 tests.

## Points restant à traiter
- Fournir ou restaurer les migrations Liquibase référencées mais absentes avant
  de relancer le backend `YP-backend`.
- Retester l'intégration frontend/backend lorsque le bon backend sera démarré.

## Fichiers concernés
- `.agents/frontend.md`

# Audit du 2026-12-23 — reprise après restauration des migrations

## Agent
Copilot SDK dans VS Code

## Sujet
Frontend — smoke test avec le backend fusionné

## Tâches réalisées
- Création des migrations Liquibase manquantes après recherche dans l'historique
  Git, puis démarrage de `YP-backend`.
- Retest navigateur de l'accueil, de l'atelier et de la modération admin.

## Décisions et résultats
- Le frontend et le backend fusionné répondent maintenant sur leurs ports
  respectifs. Les pages d'accueil, atelier, admin et modération sont en 200;
  l'atelier affiche ses fiches et roadmaps.
- La modération KSM et les témoignages restent indisponibles : les appels
  atteignent le backend, mais le faux Kernel local retourne une ressource
  introuvable (502).
- La galerie et la boutique s'affichent, mais ne contiennent aucune œuvre ou
  article dans les données locales actuelles.

## Validations effectuées
- Pages frontend testées : HTTP 200.
- Backend `/api/public/health` : HTTP 200.
- Routes admin KSM : mappées, mais réponses 502 du fait du Kernel stub.

## Points restant à traiter
- Ajouter les routes Kernel nécessaires au faux serveur local ou le remplacer
  par un Kernel de test compatible.
- Charger des données locales d'œuvres/articles si un parcours marchand doit
  être testé.

## Fichiers concernés
- `.agents/frontend.md`
