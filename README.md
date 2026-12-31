# YowPainter Frontend

Bienvenue sur le dépôt du frontend de **YowPainter**, une plateforme numérique dédiée à l'art et à la mise en valeur du travail des peintres. 

## Description de l'Application

YowPainter est une application web conçue comme une véritable galerie d'art numérique. Elle permet aux artistes d'exposer leurs œuvres de manière élégante, aux acheteurs de découvrir et d'acquérir de nouvelles toiles, et aux visiteurs d'explorer une collection d'art visuel. 

L'interface utilisateur a été spécialement pensée pour offrir une expérience "musée" premium :
- **Design Artistique** : L'interface simule une véritable toile de peinture avec des effets visuels soignés (bords de cadre, taches de peinture en SVG).
- **Parcours Utilisateur Immersif** : Des animations d'apparition fluides au défilement et des détails ergonomiques (comme un curseur personnalisé) plongent l'utilisateur dans une atmosphère créative et haut de gamme.
- **Performances** : Une navigation fluide et rapide permettant de mettre les œuvres au centre de l'attention.

## Stack Technique

Le projet repose sur des technologies web modernes et performantes :

- **Framework** : [Next.js](https://nextjs.org/) (Version 16, App Router)
- **Bibliothèque UI** : [React](https://react.dev/) (Version 19)
- **Langage** : [TypeScript](https://www.typescriptlang.org/) pour la robustesse et le typage statique
- **Styles** : [Tailwind CSS](https://tailwindcss.com/) (Version 4) pour un design système rapide, flexible et sur mesure
- **Animations** : Framer Motion (ou CSS natif) pour les animations "reveal" et les interactions dynamiques

## Lancement du Projet en Local

> Raccourci : si `YP-backend` est à côté de ce dépôt, `bash ../YP-backend/scripts/demarrer.sh` lance tout
> (base, faux kernel, backend et ce frontend). Arrêt : `bash ../YP-backend/scripts/arreter.sh`.

Le frontend appelle le backend sur `http://localhost:8090` en développement.
Depuis la racine du dépôt, créez la configuration locale et lancez PostgreSQL :

```bash
cp backend/.env.example backend/.env.local
docker compose --env-file backend/.env.local -f backend/docker-compose.yml up -d db
```

Dans un terminal séparé, démarrez le Kernel stub :

```bash
cd backend/kernel-stub
node server.js
```

Le stub se seed automatiquement. Au besoin, réappliquez le seed depuis la
racine avec `bash backend/scripts/seed-kernel-stub.sh`.

Dans un autre terminal, démarrez le backend :

```bash
cd backend
mvn spring-boot:run -Dspring-boot.run.profiles=local
```

Dans un autre terminal, installez les dépendances puis lancez le frontend :

```bash
cd frontend
npm install
npm run dev
```

Ouvrez [http://localhost:3000](http://localhost:3000).

Pour utiliser une autre URL d'API, définissez `NEXT_PUBLIC_API_URL` avant de
lancer Next.js.
