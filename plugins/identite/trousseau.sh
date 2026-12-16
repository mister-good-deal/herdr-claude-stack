# À sourcer, avec HOTE réglé. Un jeton par compte, dans le trousseau du bureau : libsecret sous Linux, trousseau de
# session sous macOS (ouvert dans les panes herdr, fermé à une simple connexion ssh).
if [[ $OSTYPE == darwin* ]]; then
    lire_jeton() { security find-generic-password -s "comptes-agents $HOTE" -a "$1" -w 2> /dev/null; }
    # « security -i » lit la commande sur son entrée : le jeton ne passe jamais en argument, visible dans ps.
    ecrire_jeton() { printf 'add-generic-password -U -s "comptes-agents %s" -a "%s" -w "%s"\n' "$HOTE" "$1" "$2" | security -i > /dev/null 2>&1; }
else
    lire_jeton() { secret-tool lookup service comptes-agents hote "$HOTE" compte "$1"; }
    ecrire_jeton() { printf %s "$2" | secret-tool store --label="GitLab $HOTE : $1" service comptes-agents hote "$HOTE" compte "$1"; }
fi
jeton() {
    lire_jeton "$1" || { echo "identite : pas de jeton pour $1 dans le trousseau (verrouillé, ou « compte-agent creer $1 »)" >&2; return 1; }
}
