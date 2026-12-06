---
name: regarder
description: "Regarder la page ouverte sur la tablette reMarkable de l'humain : son croquis, son plan, ses annotations au stylet sur une capture. Utiliser quand il dit « regarde ma tablette », « pars de mon croquis », ou pour relire ce qu'il a annoté après un `tablette:dessiner`."
---

# Regarder la tablette

```bash
"<dossier de la skill>/../../tablette.sh" page /tmp/page.png
```

`tablette.sh` est à la racine du plugin, deux dossiers au-dessus du dossier de base de cette skill. La commande écrit
l'image de la page ouverte (1620 × 2160, calques visibles, sans l'interface de la tablette) et rend en JSON :

- `image` : le chemin de l'image, à lire avec Read ;
- `document`, `page`, `pages` : le document ouvert, le numéro de sa page (à partir de 1) et son nombre de pages ;
- `calques_du_bas_vers_le_haut` : pour chacun son `nom`, s'il est `visible`, et s'il a été créé par toi ;
- `calque_courant_de_romain` : celui où l'humain dessine ;
- `sauvegardes` : les états de calques qu'on peut restaurer.

## Lire une autre page du carnet

```bash
"<dossier de la skill>/../../tablette.sh" lire-page 3 /tmp/page-3.png
```

Rend l'image de la page 3 sans que la tablette bouge : l'humain garde sa page sous les yeux. Pour relire un carnet,
enchaîne les pages ; les calques ne sont décrits que pour la page ouverte.

## Lire un calque à part

Un calque masqué n'est pas dans l'image. Pour ne voir que les annotations de l'humain, masque les autres le temps de
regarder, puis remets-les :

```bash
T="<dossier de la skill>/../../tablette.sh"
"$T" masquer "Maquette" && "$T" page /tmp/annotations.png && "$T" montrer "Maquette"
```

## À savoir

- L'image suit l'écran à quelques secondes près : la tablette enregistre la page un instant après le dernier trait.
- Son écriture se lit dans l'image. Dis ce que tu as lu avant d'agir dessus, il écrit vite.
- Les coordonnées de l'image sont celles du SVG de `tablette:dessiner` : ce que tu repères ici se réutilise tel quel
  pour dessiner ou effacer.
- La tablette en veille ne répond pas : l'erreur le dit.
