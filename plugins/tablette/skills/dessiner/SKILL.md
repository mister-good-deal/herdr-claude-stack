---
name: dessiner
description: "Dessiner sur la page ouverte de la tablette reMarkable de l'humain, en encre native qu'il peut gommer et compléter au stylet : schéma d'architecture, plan coté, annotations, ou capture d'écran posée sur la page pour qu'il la retouche. Utiliser quand l'humain demande un dessin ou un schéma « sur la tablette », et pour répondre à une demande reçue par `tablette:ecouter`."
---

# Dessiner sur la tablette

La page ouverte sur la tablette se dessine avec un SVG, que le pont convertit en traits de stylo. L'humain les voit
apparaître, peut les gommer et dessiner par-dessus.

La commande est `tablette.sh`, à la racine du plugin : deux dossiers au-dessus du dossier de base de cette skill.
Chaque commande rend du JSON ; une erreur sort en code 1 avec sa cause dans `erreur`.

```bash
T="<dossier de la skill>/../../tablette.sh"
"$T" page /tmp/page.png                     # 1. regarder : l'image de la page et ses calques
"$T" calque "Schéma"                        # 2. un calque à soi
"$T" coller "Schéma" /tmp/schema.svg        # 3. dessiner
"$T" page /tmp/page.png                     # 4. vérifier le résultat, avec Read
```

## Toujours regarder d'abord

`page` rend l'image de la page (calques visibles) et, en JSON, ses calques du bas vers le haut, le calque courant de
l'humain et les sauvegardes. Les commandes qui modifient n'agissent que sur la page vue en dernier : s'il a tourné la
page, elles refusent, et il faut relancer `page`.

## Le SVG

- **1620 × 2160 pixels**, origine en haut à gauche : `viewBox="0 0 1620 2160"`. Garde 60 px de marge.
- **Seuls les contours tracent.** Un `stroke` devient un trait de sa couleur. Un `fill` ne trace rien et ne masque
  rien : `fill="none"` partout, sauf sur le texte.
- **Le texte** (`<text>`, `<tspan>`) est tracé à un trait, de la couleur de son `fill`, à la taille de son
  `font-size`. Lisible à partir de 40 px : 44 à 56 pour une étiquette, 64 à 80 pour un titre. Pas de gras ni
  d'italique.
- **Épaisseurs** : 3 à 6 px.
- **Couleurs** : noir, et quelques couleurs franches (rouge `#d32f2f`, bleu `#1a56db`, vert `#1a7f37`, orange
  `#c2410c`). L'écran est en couleur mais peu saturé : les teintes proches se confondent, les pastels disparaissent.
- **5 000 traits au plus** par collage. Un schéma lisible en compte quelques centaines.

Pour un schéma d'architecture : des boîtes d'au moins 300 × 120, un nom par boîte, des flèches en `path` avec une
pointe en deux segments, les libellés des flèches au-dessus du trait, une couleur par famille. Vise une page qui se
lit à bout de bras : peu de boîtes, gros texte.

## Les calques

- **Dessine sur un calque à toi** (`calque NOM`, 40 caractères au plus), nommé d'après son contenu. Une page en porte
  **5 au plus** : s'il n'y a plus de place, dis-le plutôt que d'en supprimer un.
- `coller CALQUE dessin.svg` ajoute au calque ; `--remplacer` prend la place de ses traits, sauvegardés avant.
- `effacer CALQUE x,y,largeur,hauteur …` enlève les traits **entièrement contenus** dans les rectangles : prends
  large autour de ce que tu enlèves, sans englober le reste.
- `renommer`, `montrer`, `masquer`, `supprimer` : par le nom du calque.
- Tu peux modifier les calques de l'humain : chaque modification est précédée d'une sauvegarde, et `restaurer ID`
  remet le calque comme avant (les id sont dans `page`). **Dis toujours ce que tu as modifié, et sur quel calque.**
- Ne touche jamais au calque « Prompt au stylet » : c'est son ardoise de saisie.

## Poser une capture à annoter

```bash
"$T" calque "Maquette"
"$T" image "Maquette" /tmp/capture.png
```

L'image est posée en haut de la page, ramenée à sa largeur si elle la dépasse. L'humain l'annote au stylet sur un
autre calque ; `page` te rend ensuite la capture avec ses annotations. Une image n'est pas un trait : `effacer` et
les sauvegardes ne la concernent pas. Pour l'enlever, supprime son calque.

## Vérifier

Après un collage, relance `page` et lis l'image : c'est ce que l'humain voit. Vérifie que le texte ne déborde pas,
ne chevauche rien et reste lisible. Corrige par `coller … --remplacer` plutôt que par des retouches successives.

## Ce qui ne marche pas

- La tablette en veille ne répond pas : l'erreur le dit, attends que l'humain la réveille.
- Aucun document ouvert : demande-lui d'ouvrir le carnet où dessiner.
- Sur un PDF, le repère de la page n'est pas celui d'un carnet : un dessin peut tomber décalé.
