---
name: compte
description: "Le compte GitLab et la signature git de l'agent, un par modèle : savoir sous quel nom on agit, donner un compte à un nouveau modèle, renouveler un jeton, ouvrir un projet aux agents, ou agir avec le compte de l'humain quand il le demande. À utiliser quand une commande git ou glab est refusée (403, 404, « n'a pas de compte », jeton expiré), ou quand l'humain parle des comptes des agents."
---

# Le compte de l'agent

Rien à activer : avant chaque commande Bash, le plugin règle `git` et `glab` sur le compte du modèle qui la lance
(`claude-opus-5-5` affiche « Claude - Opus 5.5 »). Il suit `/model` et les sous-agents.

```bash
compte-agent qui     # le compte actif, les comptes de cette machine, l'expiration des jetons
```

## Règles

- **Garde ton compte.** Ne règle pas `user.name`, `GITLAB_TOKEN` ni `--author` à la main, et n'appelle pas
  `/usr/bin/glab` pour passer devant le plugin.
- **Le compte de l'humain, seulement quand il te demande ce geste-là** : `COMPTE_HUMAIN=1 glab mr merge 12`,
  `COMPTE_HUMAIN=1 git push`. C'est pour ce que ton rôle ne permet pas : merger sur une branche protégée, régler une
  variable CI. Son accord pour une MR ne vaut pas pour la suivante.
- **Un refus se dit, il ne se contourne pas.** Un 403 ou un 404 sur un projet veut dire que le groupe des agents n'y a
  pas accès, ou que le geste demande un rôle plus haut : dis à l'humain lequel.
- **Assigne tes MR à l'humain** (`glab mr create --assignee <lui>`) : elles ne sont plus à son nom, il ne les verrait pas
  dans sa liste.

## Gestes d'administration

Ils utilisent le compte de l'humain, admin de l'instance : demande-lui d'abord.

| Besoin | Commande |
|---|---|
| Nouveau modèle, ou nouvelle machine | `compte-agent creer claude-opus-5-5` |
| Renouveler un jeton (un an au plus) | la même ; l'ancien jeton de cette machine est révoqué |
| Ouvrir un projet aux agents | `compte-agent ouvrir moi/projet` |
| Ouvrir tous les projets de l'humain | `compte-agent ouvrir --tous`, à relancer pour les projets créés ensuite |

Droits plus fins : le rôle se règle par projet sur le groupe (`ROLE` de `~/.config/comptes-agents/config`, 30 pour
Developer), ou pour un seul modèle dans les membres du groupe.
