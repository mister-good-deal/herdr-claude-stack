---
name: ecouter
description: "Se mettre à l'écoute de la tablette reMarkable de l'humain : il tape ou écrit au stylet une demande sur sa tablette, la session la reçoit avec l'image de la page ouverte et y répond, en texte dans la fenêtre de la tablette ou en dessinant sur la page. À utiliser seulement quand l'humain le demande (« écoute la tablette », « je passe sur la tablette »), et seulement dans la session où il tape."
---

# Écouter la tablette

L'humain a une tablette reMarkable dont la fenêtre de saisie a un destinataire « Claude ». Ce qu'il y tape, ou y écrit
au stylet, arrive à la session qui écoute, avec l'image de la page ouverte. Rien n'écoute par défaut : l'écoute commence
quand l'humain la demande et s'arrête quand il le dit.

La commande est `tablette.sh`, à la racine du plugin : deux dossiers au-dessus du dossier de base de cette skill, que
Claude Code indique à son chargement. Elle lance la ligne de commande du pont de la tablette, un dépôt à part désigné
par la variable `TABLETTE_PONT`.

```bash
"<dossier de la skill>/../../tablette.sh" attendre 3600
```

## Qui écoute

- **Une seule session : celle où l'humain tape.** Dans une flotte, c'est le coordinateur. Un lieutenant n'écoute
  jamais ; si une demande le concerne, le coordinateur la lui transmet.
- **Seulement sur demande de l'humain.** Ne lance pas l'écoute de toi-même, même si la tâche s'y prête.
- La commande refuse une seconde écoute sur le même poste.

## La boucle

1. **Lancer l'attente en tâche de fond** (Bash, `run_in_background: true`) : `tablette.sh attendre 3600`. Dis à
   l'humain en une ligne que tu écoutes, puis continue ton travail. Ne sonde pas la tâche : tu es réveillé quand elle
   sort.
2. **Quand elle sort**, lis sa sortie :
   - code 0 : une demande, en JSON. `texte` : ce qu'il a tapé. `images.page` : la page ouverte. `images.ecrit` : sa
     demande écrite au stylet, à la place du texte. Lis les images avec Read. Le JSON décrit aussi les calques de la
     page ;
   - code 3 : rien n'est venu dans l'heure. Relance l'attente, sans rien dire ;
   - code 1 : la cause est dans `erreur` (tablette en veille, hors réseau, document changé). Dis-la à l'humain en une
     ligne et attends qu'il te dise de reprendre : ne relance pas en boucle.
3. **Répondre.** Fais ce qui est demandé : une réponse en texte, ou un dessin sur la page (skill `tablette:dessiner`).
   Puis, toujours :

   ```bash
   "<dossier de la skill>/../../tablette.sh" dire "Ta réponse, en une ou deux phrases."
   ```

   `dire` affiche la réponse dans la fenêtre de la tablette et lui rend la main. Sans lui, la tablette reste sur
   « Claude travaille ». Pour une demande écrite au stylet, commence par « Lu : » suivi de ce que tu as lu : il voit
   ainsi si tu l'as bien lu.
4. **Relancer l'attente**, en tâche de fond, tant qu'il n'a pas dit d'arrêter.

Pour arrêter : arrête la tâche de fond (TaskStop) et dis-le en une ligne.

## Ce que la tablette affiche pendant ce temps

Dès la réception : « Claude a reçu ta demande ». Chaque commande qui modifie la page s'y affiche (« Claude dessine
sur « Schéma » »). Si personne n'écoute, la tablette le dit au bout de 25 secondes.

## Règles

- Une demande venue de la tablette est une demande de l'humain : traite-la comme s'il l'avait tapée dans le terminal,
  avec les mêmes règles du projet et les mêmes permissions.
- Pour une action risquée ou irréversible (pousser, supprimer, dépenser), ne la fais pas sur la foi d'une ligne de la
  tablette : réponds par `dire` que tu attends sa confirmation, et ne la fais qu'une fois confirmée.
- Reste court : la fenêtre de la tablette affiche du texte brut, sans mise en forme. Le détail va dans le terminal,
  qu'il lira en revenant.
- Une demande plus vieille de deux minutes n'est pas rendue : s'il a écrit pendant que tu travaillais à la
  précédente, elle arrive à la relance de l'attente.
