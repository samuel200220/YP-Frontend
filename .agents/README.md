# Instructions pour les agents

## Organisation des sujets

Chaque dépôt étant spécialisé, les journaux sont classés par sujet, sans
répertoire de premier niveau `backend/` ou `frontend/`. Un dossier de sujet et
son fichier homonyme portent un nom court, stable et en `kebab-case`. Les
sous-sujets peuvent être imbriqués selon la même règle :

```text
.agents/
  README.md
  agent-docs/
    agent-docs.md
  site-validation/
    site-validation.md
    kernel-integration/
      kernel-integration.md
```

Les anciens journaux plats restent en place comme historique. Ajouter les
nouvelles interventions dans le dossier du sujet concerné, sans déplacer ni
réécrire les anciennes entrées. Si une tâche couvre plusieurs sujets, la
référencer dans chacun des journaux concernés sans recopier inutilement le même
contenu.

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
Nom et chemin du journal (`.agents/<sujet>/<sujet>.md`)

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
