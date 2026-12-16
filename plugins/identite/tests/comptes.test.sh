#!/usr/bin/env bash
# Le shim glab et l'aide git, avec un faux glab et un faux trousseau : bash tests/comptes.test.sh
set -euo pipefail
ici=$(cd "$(dirname "$0")/.." && pwd) T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
mkdir -p "$T/bin" "$T/.config/comptes-agents"; echo HOTE=gitlab.test > "$T/.config/comptes-agents/config"
printf '#!/bin/sh\necho "${GITLAB_TOKEN:-${GLAB_CONFIG_DIR:+config-agent}${GLAB_CONFIG_DIR:-humain}} ${GITLAB_HOST:-} $*"\n' > "$T/bin/glab"
printf '#!/bin/sh\ncase " $* " in *" claude-opus-5-5 "*) printf jeton-opus ;; *) exit 1 ;; esac\n' | tee "$T/bin/secret-tool" > "$T/bin/security"
chmod +x "$T"/bin/*; export HOME=$T PATH="$ici/shims:$ici/shims:$T/bin:$PATH"; unset AGENT_COMPTE COMPTE_HUMAIN GITLAB_TOKEN GITLAB_HOST GLAB_CONFIG_DIR
egal() { [[ $2 == "$3" ]] || { echo "✗ $1 : « $2 » au lieu de « $3 »"; exit 1; }; echo "✓ $1"; }
egal "agent : son jeton, sur l'hôte réglé" "$(AGENT_COMPTE=claude-opus-5-5 glab mr list)" "jeton-opus gitlab.test mr list"
egal "commande de l'humain" "$(glab mr list)" "humain  mr list"
egal "COMPTE_HUMAIN=1" "$(AGENT_COMPTE=claude-opus-5-5 GLAB_CONFIG_DIR=/agent COMPTE_HUMAIN=1 glab mr merge 3)" "humain  mr merge 3"
egal "sans jeton : échec, pas de repli" "$(AGENT_COMPTE=claude-opus-6 glab mr list 2> /dev/null || echo refusé)" "refusé"
egal "git credential get" "$("$ici/bin/compte-agent" credential claude-opus-5-5 get | paste -sd' ' -)" "username=claude-opus-5-5 password=jeton-opus"
egal "git credential store : rien" "$("$ici/bin/compte-agent" credential claude-opus-5-5 store)" ""
