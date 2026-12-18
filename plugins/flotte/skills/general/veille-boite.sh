#!/usr/bin/env bash
# Veille d'une boîte aux lettres, là où SendMessage ne passe pas. Le maréchal y lit ses généraux, qui écrivent chacun
# sur leur machine (HOTES="portable mac") ; un général y lit, en recours, ses lieutenants Codex
# (BOITE=~/.herdr/mail/general.md, sans HOTES). Attend au plus $1 s, puis affiche toutes les lignes jamais lues. Le
# pointeur de lecture est persistant : une ligne arrivée entre deux veilles n'est jamais perdue.
#   veille-boite.sh [secondes]     BOITE=~/.herdr/mail/marechal.md   HOTES="portable mac" (alias ssh, même chemin sous le Home)
set -uo pipefail
boite=${BOITE:-$HOME/.herdr/mail/marechal.md}
hotes=${HOTES:-}
distante=${boite#"$HOME"/}   # même chemin sous le Home de chaque hôte : ssh démarre dans le Home, qui diffère sur un Mac
mkdir -p "$(dirname "$boite")"   # les pointeurs de lecture vivent à côté de la boîte locale
lu() { cat "$boite.lu-$1" 2> /dev/null || echo 0; }
compte() {
    if [ "$1" = local ]; then wc -l < "$boite" 2> /dev/null || echo 0
    else timeout 15 ssh -o BatchMode=yes "$1" "wc -l < '$distante' 2> /dev/null || echo 0" 2> /dev/null; fi
}
lignes() {
    if [ "$1" = local ]; then tail -n +"$2" "$boite"
    else timeout 15 ssh "$1" "tail -n +$2 '$distante'" | sed "s/^/[$1] /"; fi
}
fin=$((SECONDS + ${1:-3500}))
while (( SECONDS < fin )); do
    neuf=()
    for h in local $hotes; do
        c=$(compte "$h"); c=${c:-0}
        (( c > $(lu "$h") )) && neuf+=("$h")
    done
    if (( ${#neuf[@]} )); then
        sleep 20
        for h in "${neuf[@]}"; do
            c=$(compte "$h")
            lignes "$h" $(($(lu "$h") + 1)) | head -n $((c - $(lu "$h")))
            echo "$c" > "$boite.lu-$h"
        done
        exit 0
    fi
    sleep 15
done
echo "veille : rien en ${1:-3500} s"
