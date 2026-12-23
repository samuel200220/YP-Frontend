# Instructions pour les agents

## Organisation des sujets

Chaque dépôt étant spécialisé, tous les journaux restent directement dans
`.agents/`. Ne pas créer de sous-dossiers `backend/` ou `frontend/` (ni de
sous-dossiers par sujet). Utiliser un fichier plat par sujet, avec un nom court
et explicite en `kebab-case` :

```text
.agents/
  README.md
  gouvernance.md
  accessibilite.md
```

Avant d'ajouter une entrée, rechercher le fichier du sujet concerné. Si une
tâche couvre plusieurs sujets, la référencer dans chacun des journaux concernés
sans recopier inutilement le même contenu.

## Historique des interventions

Les journaux sont append-only. Ne pas supprimer, renommer, remplacer ou
réécrire les entrées existantes. Ajouter chaque nouvelle intervention à la fin
du journal, sous un titre daté. Si plusieurs interventions ont lieu le même
jour, préciser l'heure ou ajouter un suffixe séquentiel.

Chaque entrée doit permettre de comprendre le changement sans relire la
conversation et contenir les sections suivantes :

```markdown
# Audit du AAAA-MM-JJ

## Agent
Nom ou identifiant de l'agent

## Sujet
Nom et chemin du journal (`.agents/<sujet>.md`)

## Tâches réalisées
- ...

## Décisions et résultats
- ...

## Validations effectuées
- ...

## Points restant à traiter
- ...

## Fichiers concernés
- `chemin/vers/le/fichier`
```

Décrire explicitement les validations échouées et les actions restantes.
Pour corriger une ancienne décision, ajouter une nouvelle entrée qui cite
l'entrée concernée au lieu de la modifier.

## Compte rendu

La réponse finale doit mentionner le sujet et le journal mis à jour, résumer
les tâches et validations, puis signaler les points restant à traiter.
