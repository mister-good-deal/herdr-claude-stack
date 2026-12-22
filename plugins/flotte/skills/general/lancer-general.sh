#!/usr/bin/env bash
# Lance le général d'une machine : session Claude Code nommée gnrl-<machine>, dans le Home de la machine.
#   lancer-general.sh <machine> [fichier-de-mission]
# <machine> : profil herdr de la machine (herdr machine list). Le fichier de mission, facultatif, suit l'ordre de mission.
# Modèle et effort : .general de ~/.herdr/flotte.json, sur la machine du maréchal (GNRL_MODEL et GNRL_EFFORT passent
# devant). GNRL_AUTOCOMPACT (500000).
set -euo pipefail
[ $# -ge 1 ] || { sed -n '3,6p' "$0" >&2; exit 2; }
machine=$1 nom=gnrl-$1 mission=${2:-}
[[ $nom =~ ^[a-z][a-z0-9_-]{0,31}$ ]] || { echo "✗ nom herdr invalide : $nom" >&2; exit 2; }
[ -z "$mission" ] || [ -f "$mission" ] || { echo "✗ mission introuvable : $mission" >&2; exit 2; }
conf=$HOME/.herdr/flotte.json
[ -f "$conf" ] || { echo "✗ pas de config : $conf. Crée-la avec l'humain (skill general, « Le maréchal »)." >&2; exit 5; }
modele=$(jq -er '.general.model' "$conf") && effort=$(jq -er '.general.effort' "$conf") \
    || { echo "✗ $conf : .general.model et .general.effort attendus" >&2; exit 5; }

h=(herdr --machine "$machine")
"${h[@]}" agent list | jq -e --arg n "$nom" '.result.agents[] | select(.name == $n)' > /dev/null \
    && { echo "✗ $nom tourne déjà" >&2; exit 3; }
# FLOTTE_ROLE : le mod de la flotte refuse à un général d'écrire à un autre général.
pane=$("${h[@]}" workspace create --label "$nom" --env FLOTTE_ROLE=general --no-focus | jq -r '.result.root_pane.pane_id')
[ -n "$pane" ] && [ "$pane" != null ] || { echo "✗ workspace non créé sur $machine" >&2; exit 4; }
"${h[@]}" pane run "$pane" cd > /dev/null   # le Home de la machine distante, quel que soit son chemin
"${h[@]}" agent start "$nom" --kind claude --pane "$pane" --timeout 180000 -- \
    --model "${GNRL_MODEL:-$modele}" --effort "${GNRL_EFFORT:-$effort}" --autocompact "${GNRL_AUTOCOMPACT:-500000}" \
    > /dev/null
ordre="Tu es $nom, le général de la machine $machine dans la flotte de l'humain. Charge la skill flotte:general et suis-la.
Ton chef est le maréchal, sur une autre machine : il t'écrit dans ce pane par herdr, et tu lui réponds par la boîte aux
lettres de ta machine, ~/.herdr/mail/marechal.md. Si l'humain tape ici, ses ordres passent avant ceux du maréchal :
préviens alors le maréchal. Pas encore de mission : annonce-toi au maréchal par la boîte, puis attends."
[ -z "$mission" ] || ordre="${ordre%Pas encore*}Ta mission suit.

$(cat "$mission")"
"${h[@]}" agent prompt "$nom" "$ordre" > /dev/null
echo "lancé : $nom sur $machine (pane $pane, ${GNRL_MODEL:-$modele} effort ${GNRL_EFFORT:-$effort})"
