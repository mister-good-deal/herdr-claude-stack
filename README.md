# herdr-claude-stack

Des skills et des mods Claude Code pour travailler avec **une flotte d'agents** dans **herdr**, pour **montrer** à
l'humain ce qu'on fait, dans un pane à droite de son terminal, pour mener le travail **de l'idée à la MR** sur Spec-Kit,
et pour suivre **les limites d'abonnement** dans le footer.

Les plugins sont écrits en français et tirés d'un vrai projet. Ils supposent l'environnement Ghostty + herdr + Claude Code
+ terminal-browser, décrit dans [docs/environnement.md](docs/environnement.md).

## Les plugins

| Plugin | Contenu | Pour |
|---|---|---|
| **`flotte`** | skills `general` et `lieutenant`, scripts `lancer-general.sh`, `lancer-lieutenant.sh` et `veille-boite.sh`, config `.claude/flotte.json` par projet, garde-fous (mod) | mener une flotte sur plusieurs machines : un maréchal, un général par machine, des lieutenants un par lot, chacun dans son worktree herdr, avec une G1 avant le code, une relecture indépendante, un push et une MR par lot |
| **`vitrine`** | skills `montrer`, `lire`, `carte`, `apercu` et `disposition` | montrer à l'humain des images côte à côte, un document markdown en thème Nord (pages de validation comprises), une carte à zoom sémantique pour relire une MR sur un seul écran, ou un écran vivant de l'app web qu'il peut cliquer, dans terminal-browser à droite ; disposer l'onglet herdr pour lire, comparer des variantes ou suivre des journaux |
| **`chantier`** | skills `dev-workflow`, `bug-workflow` et `idea-workflow` | mener une feature, un bug ou une idée sur Spec-Kit 1.2+, de la description à la MR, avec des gates humaines montrées en page |
| **`tablette`** | skills `ecouter`, `dessiner` et `regarder` | se servir d'une tablette reMarkable comme tableau blanc de la session : lire le croquis de l'humain, dessiner un schéma en encre native sur sa page, y poser une capture à annoter, et recevoir les demandes qu'il écrit au stylet |
| **`identite`** | skill `compte`, script `compte-agent`, identité par commande (mod) | donner à chaque modèle son compte GitLab et sa signature git, pour voir d'un coup d'œil qui a fait quoi |
| **`usage-limits`** | footer (mod) | voir le compte et son forfait, les messages envoyés, le contexte, la fenêtre d'auto-compact, les limites d'abonnement, le modèle et son effort sans quitter la conversation |

## Installer

Dans une session Claude Code :

```
/plugin install flotte --marketplace mister-good-deal/herdr-claude-stack
/plugin install vitrine --marketplace mister-good-deal/herdr-claude-stack
/plugin install chantier --marketplace mister-good-deal/herdr-claude-stack
/plugin install usage-limits --marketplace mister-good-deal/herdr-claude-stack
/plugin install tablette --marketplace mister-good-deal/herdr-claude-stack
```

Depuis un shell :

```bash
claude plugin install flotte --marketplace mister-good-deal/herdr-claude-stack
claude plugin install vitrine --marketplace mister-good-deal/herdr-claude-stack
claude plugin install chantier --marketplace mister-good-deal/herdr-claude-stack
claude plugin install usage-limits --marketplace mister-good-deal/herdr-claude-stack
claude plugin install tablette --marketplace mister-good-deal/herdr-claude-stack
```

- Réponds `y` pour ajouter la marketplace, puis choisis la portée : utilisateur pour tous tes projets, ou projet. Pour
  un projet, l'activation s'écrit dans son `.claude/settings.json` (`enabledPlugins`), et tout clone du projet en
  hérite.
- Dans une session, les skills s'appellent `flotte:general`, `flotte:lieutenant`, `vitrine:montrer`,
  `vitrine:lire`, `vitrine:carte`, `vitrine:apercu`, `vitrine:disposition`, `chantier:dev-workflow`,
  `chantier:bug-workflow`, `chantier:idea-workflow`, `tablette:ecouter`, `tablette:dessiner` et `tablette:regarder`.
- Pour Codex : `./install-codex.sh` lie les skills dans `~/.codex/skills/`.

## Ce que fait la flotte

```
humain ──► maréchal ──herdr --machine <m> agent prompt──► gnrl-<m>     (un général par machine distante)
              │  ▲                                            │  │
              │  └──────── boîte aux lettres (ssh) ───────────┘  │
              └──herdr agent prompt──► lt-<sujet>                └──herdr agent prompt──► lt-<sujet>
                          (lieutenant ──SendMessage──► son général, sur la même machine)
```

- **Le maréchal** est la session où l'humain tape, sur sa machine. Il est le général de cette machine, commande les
  généraux des autres et rend compte directement à l'humain.
  - Il lance un général par machine distante (`lancer-general.sh <machine>`), dans le Home de la machine, avec le
    modèle et l'effort de `~/.herdr/flotte.json` (clé `general`).
  - Il leur écrit par `herdr --machine <m> agent prompt gnrl-<m>`, et lit leurs comptes rendus dans la boîte aux lettres
    de leur machine (`veille-boite.sh`, par SSH).
  - **Tout passe par lui** : un général ne parle jamais à un autre général.
- **Un général** (`gnrl-<machine>`) mène sa machine, comme le coordinateur de la version 0.4 menait un projet.
  - Lancé dans le Home, il ne charge les règles d'aucun projet : le travail d'un projet part à un lieutenant lancé dans
    ce projet, et le général lit les règles du projet avant chaque décision.
  - Il lance ses lieutenants (`lancer-lieutenant.sh`) et juge leurs G1.
  - Il fait relire leurs MR par un sous-agent Opus et vérifie chaque bloquant dans le code.
  - Il arme les merges et remonte au maréchal ce qui est à l'humain.
- **Un lieutenant** travaille un lot dans son worktree, sur la machine de son général.
  - Il délègue à ses sous-agents (outil `Agent` de Claude Code), jamais à de nouvelles sessions herdr : la barre herdr
    d'une machine ne montre que son général et ses lieutenants.
  - Il poste sa G1 avant de coder, passe ses gates et fait UN push, puis rend compte par `SendMessage`.
  - Le message arrive sans toucher à la saisie de l'humain : c'est la raison de ce canal.
- **Les ordres de l'humain passent avant tout**, y compris quand il tape dans le pane d'un général ou d'un lieutenant.
- **Personne n'écrit par `herdr agent prompt` dans le pane du maréchal**, où l'humain tape : le mod `flotte` le refuse.
- **Une config par projet** : `.claude/flotte.json`, commité, fixe le modèle et l'effort par défaut des lieutenants et de
  leurs sous-agents.

  ```json
  {
    "lieutenant": { "model": "opus", "effort": "medium" },
    "sousAgent": { "model": "sonnet", "effort": "medium" }
  }
  ```

  - Le général la lit avant de lancer un lieutenant. Si elle manque, il la crée avec l'humain, en lui posant les
    questions, et `lancer-lieutenant.sh` refuse de lancer sans elle.
  - Un lieutenant lance ses sous-agents avec `sousAgent`. Si son worktree n'a pas le fichier, il demande les valeurs à
    son général.
- **Les règles du projet passent avant les skills.** Les skills ne gardent que la mécanique et renvoient au fichier
  d'instructions du projet (`AGENTS.md` ou `CLAUDE.md`) pour le rail git, les gates et les fiches.

## Ce que fait le chantier

- **`/dev-workflow`** : une feature. specify → clarify → plan → tasks → analyze → issues → assign → implement ⇄
  converge → verify → review, avec trois gates humaines.
- **`/bug-workflow`** : un bug, de l'issue ou du signalement jusqu'à la MR. Le diagnostic est validé avant le code, un
  test de régression échoue d'abord, et le verdict est vérifié, partiel ou échoué.
- **`/idea-workflow`** : une idée avant toute spec. intake → research → define → shape → decide ; un go devient une
  issue puis un `/dev-workflow`.
- **Prérequis** : Spec-Kit 1.2+, avec les extensions `bug` et `assess`, et un CLI de tracker.
- **Un fichier projet par dépôt** : `.specify/workflow-project.md` porte le rail git, les gates, le tracker et les pages
  de validation. Sans lui, les skills s'arrêtent ; un gabarit est en annexe de `dev-workflow`.
- **Les gates humaines** se montrent en page, par exemple avec `vitrine:lire`. La question reste dans le terminal.

## Ce que fait la tablette

```
humain ── stylet ──► tablette reMarkable ◄── SSH ── pont (ligne de commande) ◄── session Claude Code
```

- **`tablette:regarder`** : l'image de la page ouverte et ses calques. « Pars de mon croquis. »
- **`tablette:dessiner`** : un SVG devient des traits de stylo sur un calque de la page, que l'humain gomme et
  complète ; une capture d'écran se pose sur la page pour qu'il l'annote.
- **`tablette:ecouter`** : l'humain tape ou écrit au stylet sur la tablette, avec « Claude » pour destinataire ; la
  session reçoit la demande et l'image de la page, répond dans la fenêtre de la tablette ou sur la page.
- **Rien ne tourne par défaut.** Pas de serveur, pas de démon : chaque geste est une commande, et l'écoute est une
  tâche de fond que la session lance quand l'humain le demande. Dans une flotte, seul le maréchal écoute.
- **Prérequis** : le pont de la tablette, un dépôt à part qui sait joindre la tablette de l'humain et l'interface
  qu'il y ajoute. La variable `TABLETTE_PONT` désigne son dossier (celui qui contient `outils/tablette.sh`) ; il lui
  faut `uv`, `ssh` avec la clé de la tablette, un chemin réseau vers elle (Tailscale, ou USB) et `pdftoppm`.

## Le mod de `flotte`

Trois garde-fous sur le shell :
- `herdr agent prompt` vise un lieutenant (`lt-…`), ou un général (`gnrl-…`) si c'est le maréchal qui écrit : les
  lanceurs posent `FLOTTE_ROLE` dans la session d'un général et d'un lieutenant, et le mod refuse alors un prompt vers
  un général ;
- son message ne commence jamais par `!`, que le pane du lieutenant lancerait comme commande shell ;
- `pkill` et `killall` sont refusés : un processus s'arrête par son PID.

## Le plugin `identite`

Avant chaque commande Bash, il regarde quel modèle la lance, sous-agents compris, et règle `git` et `glab` sur le compte
GitLab de ce modèle : « Claude - Opus 5.5 », « Claude - Sonnet 5.5 »… L'agent n'a rien à activer.

- **Comptes** : des comptes de service GitLab, réunis dans un groupe. Le rôle du groupe sur chaque projet fixe ce que les
  agents peuvent faire.
- **Coordinateur** : le modèle qui mène une flotte (maréchal ou général) a un second compte, Maintainer, à qui la branche par défaut reste
  fermée (`compte-agent flotte`).
- **Jetons** : un par modèle et par machine, dans le trousseau du bureau (libsecret, ou celui de macOS), jamais dans un fichier ni dans l'environnement du shell.
- **Pas de repli** : un modèle sans compte ne peut ni signer ni appeler `glab`. Les commandes `!` de l'humain restent les
  siennes, et `COMPTE_HUMAIN=1` emprunte son compte pour un geste qu'il demande.
- **Ce n'est pas une barrière de sécurité** : les agents tournent sous le même utilisateur Unix que l'humain, et peuvent
  lire ce qu'il peut lire. Le plugin dit qui agit ; il n'enferme personne.
- **GitHub** : les commits portent le nom du modèle, mais `gh` et `git push` gardent le compte de l'humain.
- **Installer** : GitLab avec un compte admin, `glab`, `jq`, `secret-tool` sous Linux (macOS a déjà `security`), puis, sur chaque machine :

  ```bash
  mkdir -p ~/.config/comptes-agents
  printf 'HOTE=gitlab.exemple.fr\nGROUPE=agents-ia\n' > ~/.config/comptes-agents/config
  plugins/identite/bin/compte-agent creer claude-opus-5-5
  plugins/identite/bin/compte-agent ouvrir moi/mon-projet
  ```

## Le mod `usage-limits`

Il remplace le footer de la session : le compte actif et son forfait au centre, puis à droite les messages envoyés, le
contexte et l'utilisation des limites d'abonnement. Il ajoute le modèle et son effort au bout de la ligne du bas.

```
                         ☺  you@example.com / Claude Ultra          ❯  12 │ ⛁  84k/1M ⇥ 500k │ ⁷ʲ◔ 18% ↻ ven. 27 00:00
⏵⏵ auto mode on · Fable 5.2 · high
```

- `☺` : email du compte connecté et son forfait (`Claude Pro`, `Claude Max x5`, `Claude Ultra`…), lus dans
  `~/.claude.json` (`oauthAccount`) et relus après chaque réponse. Le forfait est le `planDisplayName` du compte.
- `❯` : messages envoyés dans la session, tapés ou par Remote Control ; `/clear` remet le compte à zéro.
- `⛁` : tokens du contexte actuel / taille de la fenêtre du modèle.
- `⇥` : fenêtre d'auto-compact, en tokens (`--autocompact`, réglage `autoCompactWindow`) ; absente si l'auto-compact
  est coupé.
- `⁵ʰ` : fenêtre de 5h, % utilisé et temps avant le reset. Elle n'apparaît que si l'API la remonte, et jamais sur
  `Claude Ultra`, qui n'en a plus.
- `⁷ʲ` : fenêtre hebdomadaire, % utilisé et date du reset, à l'heure locale de la machine.
- En bas à gauche, après la ligne de Claude Code : le modèle de la session et son niveau d'effort. L'effort apparaît à
  la première requête de la session, car c'est elle qui le porte.
- Couleurs du thème : vert sous 50 %, orange sous 80 %, rouge au-delà (jauges `○◔◑◕●` et contexte).

Les % viennent de la dernière réponse de l'API, mise à jour à chaque réponse ; le compte à rebours avance toutes les
30 s. Avec une clé API, il n'y a ni compte ni limites d'abonnement.

Réglages en tête de `plugins/usage-limits/hooks/register.tsx` : `RIGHT_PAD`, la marge droite du footer pour le centrage,
et `ICON_GAP`, deux espaces après une icône, car Ghostty ≥ 1.2 fait déborder les symboles sur la case vide suivante (un
seul ailleurs).

## Licence

MIT, voir [LICENSE](LICENSE).
