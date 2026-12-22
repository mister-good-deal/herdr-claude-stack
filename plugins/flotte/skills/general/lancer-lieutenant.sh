#!/usr/bin/env bash
# Lance un lieutenant herdr : worktree + workspace, session Claude Code, lettre de mission comme premier prompt.
#   lancer-lieutenant.sh <nom> <dépôt> <branche> <base> <fichier-de-mission>
# Toujours sur la machine du général qui le lance : un lieutenant ne travaille jamais à distance.
# <nom> : lt-<sujet>. <base> : la référence de départ, ex. origin/main ou origin/release/1.2.0.
# Modèle et effort : .lieutenant de <dépôt>/.claude/flotte.json, la config de flotte du projet (LT_MODEL et LT_EFFORT
# passent devant, pour un lieutenant hors norme). LT_AUTOCOMPACT (500000).
set -euo pipefail
[ $# -ge 5 ] || { sed -n '3,7p' "$0" >&2; exit 2; }
nom=$1 depot=$2 branche=$3 base=$4 mission=$5
[[ $nom =~ ^[a-z][a-z0-9_-]{0,31}$ ]] || { echo "✗ nom herdr invalide : $nom" >&2; exit 2; }
[ -f "$mission" ] || { echo "✗ mission introuvable : $mission" >&2; exit 2; }
conf=$depot/.claude/flotte.json
[ -f "$conf" ] || { echo "✗ pas de config de flotte : $conf. Crée-la avec l'humain (skill general, « La config de la flotte »)." >&2; exit 5; }
modele=$(jq -er '.lieutenant.model' "$conf") && effort=$(jq -er '.lieutenant.effort' "$conf") \
    || { echo "✗ $conf : .lieutenant.model et .lieutenant.effort attendus" >&2; exit 5; }

herdr agent list | jq -e --arg n "$nom" '.result.agents[] | select(.name == $n)' > /dev/null \
    && { echo "✗ $nom tourne déjà" >&2; exit 3; }
ws=$(herdr worktree create --cwd "$depot" --branch "$branche" --base "$base" --label "$nom" --no-focus \
    | jq -r '.result.workspace.workspace_id')
[ -n "$ws" ] && [ "$ws" != null ] || { echo "✗ worktree non créé" >&2; exit 4; }
# FLOTTE_ROLE : le mod de la flotte refuse à un lieutenant d'écrire à un général.
herdr pane run "$ws:p1" 'export FLOTTE_ROLE=lieutenant' > /dev/null
herdr agent start "$nom" --kind claude --pane "$ws:p1" --timeout 180000 -- \
    --model "${LT_MODEL:-$modele}" --effort "${LT_EFFORT:-$effort}" --autocompact "${LT_AUTOCOMPACT:-500000}" \
    > /dev/null
herdr agent prompt "$nom" "$(cat "$mission")" > /dev/null
echo "lancé : $nom (workspace $ws, pane $ws:p1, branche $branche sur $base, ${LT_MODEL:-$modele} effort ${LT_EFFORT:-$effort})"
