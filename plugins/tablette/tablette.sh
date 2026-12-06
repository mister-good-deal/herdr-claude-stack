#!/bin/sh
# Lance la ligne de commande du pont de la tablette depuis une skill du plugin. Le pont est un dépôt à part, qui
# sait joindre la tablette de l'humain : TABLETTE_PONT désigne son dossier, celui qui contient outils/tablette.sh.
set -eu
: "${TABLETTE_PONT:?TABLETTE_PONT doit désigner le dépôt du pont de la tablette (il contient outils/tablette.sh)}"
[ -x "$TABLETTE_PONT/outils/tablette.sh" ] || { echo "tablette: pas de outils/tablette.sh dans $TABLETTE_PONT" >&2; exit 1; }
exec "$TABLETTE_PONT/outils/tablette.sh" "$@"
