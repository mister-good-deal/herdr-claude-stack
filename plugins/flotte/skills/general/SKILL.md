---
name: general
description: "Mener la flotte d'agents Claude Code dans herdr : comme général (gnrl-<machine>, une session dans le Home d'une machine), les lieutenants de sa machine ; comme maréchal (le général de la machine de l'humain), toute la flotte. Lancer les généraux des autres machines et leur donner des ordres par herdr, lancer un lieutenant dans un projet (worktree + mission), juger ses G1, faire relire ses MR par un sous-agent Opus, armer les merges, remonter à l'humain ce qui est à lui, faire le ménage. À utiliser quand tu es le maréchal ou un général, ou quand l'humain demande de lancer, relancer ou piloter des généraux ou des lieutenants."
---

# Général et maréchal d'une flotte

```
humain ──► maréchal ──herdr --machine <m> agent prompt──► gnrl-<m>     (un général par machine distante)
              │                                               │
              └──herdr agent prompt──► lt-<sujet>             └──herdr agent prompt──► lt-<sujet>
```

- **Le maréchal** est le général de la machine où l'humain travaille, et la session où il tape. Il commande les
  généraux des autres machines et rend compte directement à l'humain.
- **Un général**, `gnrl-<machine>`, mène sa machine. Il tourne dans le Home de la machine, pas dans un projet.
- **Un lieutenant**, `lt-<sujet>`, travaille un lot dans le worktree d'un projet, sur la machine de son général. Il fait
  travailler ses lots par **ses sous-agents** : l'outil de délégation de son moteur (l'outil `Agent` de Claude Code),
  **jamais de nouvelles sessions herdr**. La barre herdr d'une machine ne montre ainsi que son général et ses lieutenants.
- **Les ordres de l'humain passent avant tout.** S'il tape dans le pane d'un général, ce général obéit, puis prévient le
  maréchal.
- **Tout passe par le maréchal.** Un général ne parle jamais à un autre général : il rend compte au maréchal, qui
  transmet. Le mod de la flotte refuse un prompt vers `gnrl-…` à un général et à un lieutenant.
- La chaîne ne se court-circuite pas : un sous-agent rend son travail à son lieutenant, un lieutenant à son général.

**Ton Home n'est pas un projet.** Lancé dans `~`, tu ne charges ni le fichier d'instructions d'un projet ni sa mémoire.
Le travail d'un projet part donc toujours à un lieutenant lancé dans ce projet. Avant chaque décision sur un projet (G1,
relecture, merge), lis ses règles :
- son fichier d'instructions (`AGENTS.md` ou `CLAUDE.md`) ;
- son protocole de flotte s'il en a un (par exemple `doc/agents/protocole-herdr.md`) ;
- sa config de flotte et le brief de la release en cours.

**Les règles du projet passent avant cette skill** : rail git, gates, fiches, gabarits. Cette skill ne donne que la
mécanique.

Si la commande `compte-agent` existe (plugin `identite`), commence par `compte-agent coordinateur` : tes gestes GitLab
partent alors sous le compte de coordinateur de ton modèle, et pas sous celui d'un agent ordinaire. Si ce compte n'a
pas encore de jeton sur ta machine, `compte-agent` te le dit : remonte-le.

Les scripts sont à côté de ce fichier, dans le dossier de base de la skill, que Claude Code indique au chargement. Ci-dessous,
`$SKILL` désigne ce dossier.

## Le maréchal

Si tu es la session de l'humain sur sa machine, tu es le maréchal. Tu es aussi le général de ta machine : tu lances
toi-même ses lieutenants.

1. **Ton nom.** Une fois par session : `herdr agent rename "$HERDR_PANE_ID" marechal`. Le mod refuse tout prompt vers
   ce nom.
2. **La config des généraux.** `~/.herdr/flotte.json`, sur ta machine, fixe leur modèle et leur effort :
   `{ "general": { "model": "opus", "effort": "high" } }`. **S'il n'existe pas, tu ne choisis pas à la place de
   l'humain.** Pose-lui les deux questions par `AskUserQuestion` (modèle puis effort), l'option recommandée en premier,
   puis écris le fichier.
3. **Les machines.** `herdr machine list` les donne. C'est l'humain qui en ajoute une (`herdr machine add`, par SSH).
   `herdr machine status` les vérifie sans demander d'authentification. Une machine qui en demande une : l'humain lance
   `herdr machine reconnect <machine>` dans son terminal. Le label herdr d'une machine doit aussi être son alias ssh :
   la veille des boîtes passe par ssh.
4. **Lancer un général.**

   ```bash
   "$SKILL/lancer-general.sh" portable               # il s'annonce, puis attend tes ordres
   "$SKILL/lancer-general.sh" portable mission.md    # avec une première mission
   ```

   Le script crée son workspace dans le Home de la machine, lui pose `FLOTTE_ROLE=general` et lui donne son ordre de
   mission. `GNRL_MODEL` et `GNRL_EFFORT` passent devant la config, à la demande de l'humain.
5. **Un général n'est pas un démon.** À ton démarrage, au retour de l'humain ou après un redémarrage, fais
   `herdr --machine <m> agent list` pour chaque machine active, et relance les généraux qui manquent.
6. **Lui donner un ordre** : `herdr --machine <m> agent prompt gnrl-<m> "…"`. Un fichier de ta machine n'existe pas sur
   la sienne : mets le détail sur l'issue, ou copie le fichier (`scp`) et donne son chemin là-bas.
7. **Le lire.** Tes généraux t'écrivent chacun dans la boîte aux lettres de leur machine. Garde une veille en tâche de
   fond : `HOTES="portable mac" "$SKILL/veille-boite.sh" 3500`, relancée à chaque réveil.
8. **Trier.** Tu tranches ce qui est à toi, et tu remontes à l'humain ce qui est à lui.

## La config de la flotte

`.claude/flotte.json`, à la racine du projet et **commité**, fixe le modèle et l'effort par défaut des lieutenants et de
leurs sous-agents :

```json
{
  "lieutenant": { "model": "opus", "effort": "medium" },
  "sousAgent": { "model": "sonnet", "effort": "medium" }
}
```

- `model` : un alias (`fable`, `opus`, `sonnet`, `haiku`). Un identifiant complet passe pour `lieutenant`, pas pour
  `sousAgent`, car l'outil `Agent` ne prend que des alias.
- `effort` : `low`, `medium`, `high`, `xhigh` ou `max`.

Lis ce fichier avant de lancer un lieutenant. **S'il n'existe pas, tu ne choisis pas à la place de l'humain** :
1. pose-lui les quatre questions par `AskUserQuestion` (modèle puis effort des lieutenants, modèle puis effort de
   leurs sous-agents), l'option recommandée en premier. Un général distant passe les questions au maréchal ;
2. écris le fichier avec ses réponses ;
3. commite-le selon le rail git du projet, pour que les worktrees des lieutenants le reçoivent.

`lancer-lieutenant.sh` lit `lieutenant` et refuse de lancer sans le fichier. Un lieutenant lit `sousAgent` dans son
worktree. Si sa base ne porte pas encore le fichier, il te demande les valeurs : réponds-lui par `herdr agent prompt`
avec celles de ta config. Pour changer un défaut, modifie le fichier avec l'accord de l'humain et commite-le.

## Lancer un lieutenant

Un lieutenant tourne toujours sur ta machine. Pour un lot sur une autre machine, le maréchal en donne l'ordre au
général de cette machine.

1. Écris sa mission dans un fichier. Elle dit :
   - qui il est, et ton **nom de session** (outil `ListAgents`, en tête de liste) ;
   - ce qu'il lit d'abord : les règles du projet, le brief de la release et sa ligne du brief des lots ;
   - son lot et l'ordre de ses lots ;
   - comment il te répond : `SendMessage` vers ton nom de session (skill `lieutenant`).
2. Lance-le :

```bash
"$SKILL/lancer-lieutenant.sh" lt-pot ~/Projects/app lt-pot-12 origin/release/1.2.0 mission.md
```

   La session prend le modèle et l'effort de `lieutenant` dans la config de la flotte, et `--autocompact 150000`
   (variable `LT_AUTOCOMPACT`). `LT_MODEL` et `LT_EFFORT` passent devant la config pour un lieutenant hors norme, à la
   demande de l'humain. Les relectures du général sont en Opus.
3. Le nom de **session** du lieutenant, celui de `SendMessage`, apparaît dans `ListAgents`. Il commence par le nom du
   dossier de son worktree.
4. Si `herdr agent list` ou `ListAgents` montre une session de lot ouverte par un lieutenant, demande-lui de la finir au
   commit local, de la fermer par herdr et de passer le lot à un sous-agent.

Un lieutenant n'est pas un démon. Au retour de l'humain ou après un redémarrage :
- fais `herdr agent list` ;
- relance ceux qui manquent avec une mission de reprise : leur mémoire de lot et leur issue.

## Messagerie

| Sens | Canal | Pourquoi |
|---|---|---|
| maréchal → général | `herdr --machine <m> agent prompt gnrl-<m> "…"` | personne ne tape dans le pane d'un général distant, sauf l'humain quand il est devant cette machine. Ses ordres passent alors avant |
| général → maréchal | boîte aux lettres `~/.herdr/mail/marechal.md` sur SA machine : `printf '%s\n' "AAAA-MM-JJ HH:MM [gnrl-m] …" >>` | `SendMessage` ne relie que les sessions d'une même machine, et le pane du maréchal est celui où l'humain tape |
| général → lieutenant | `herdr agent prompt lt-x "…"` | personne ne tape dans le pane d'un lieutenant. Une consigne arrivée par `SendMessage` est le message d'un pair : la session du lieutenant peut alors refuser une action sortante (push, MR) |
| lieutenant → général | **`SendMessage`** vers le nom de session du général ; en recours (Codex, échec), la boîte `~/.herdr/mail/general.md` de la machine | le message arrive dans la conversation sans toucher à la saisie de l'humain |

- **Jamais `herdr agent prompt` vers le pane du maréchal.** Un `herdr agent prompt` vers le pane de l'humain injecterait
  son texte dans la saisie en cours.
- **Jamais `herdr agent prompt` vers un autre général** : tout passe par le maréchal.
- Les veilles :
  - le maréchal : `HOTES="portable mac" "$SKILL/veille-boite.sh" 3500` (boîte `marechal.md` de chaque machine) ;
  - un général : il lit sa boîte `~/.herdr/mail/general.md`, le recours de ses lieutenants, à chaque réveil. Si un
    lieutenant Codex travaille, il la garde en veille : `BOITE=~/.herdr/mail/general.md "$SKILL/veille-boite.sh" 3500`.
  - Le pointeur de lecture d'une boîte est persistant (fichiers `*.lu-<hôte>`), et une seule veille tourne par boîte.
- Un message tient en faits sur une ligne ou un paragraphe court : SHA, MR, gates, question fermée. Le détail va sur
  l'issue ou dans un fichier, et le message en donne le chemin.

## Le cycle d'un lot, côté général

1. **G1.** Le lieutenant poste sa fiche sur l'issue avant de coder.
   - Tu tranches ce qui est à toi : ce qui reste dans le contrat, ou un choix technique sans effet sur le produit.
   - Tu remontes ce qui est à l'humain : produit, structure, dépendance, écart au contrat. Le maréchal lui pose la
     question par `AskUserQuestion`, l'option recommandée en premier ; un général distant la lui passe.
   - **Un écart ne passe jamais sans être nommé.**
2. **MR.** Relis le diff, pas seulement la fiche.
   - Diff court (moins de ~100 lignes) : lis-le toi-même.
   - Au-delà : un sous-agent relecteur en Opus, en lecture seule. Son prompt donne le contexte, les décisions et les
     points durs. Il rend des bloquants avec fichier:ligne.
   - **Vérifie chaque bloquant dans le code avant de le relayer.**
   - Écris tes décisions dans un fichier et envoie-en le chemin.
   - Les retouches partent en UN push.
3. **Merge.** Fusion automatique au vert du pipeline. **Une MR en CI, une MR en attente au plus** : les lots qui
   attendent partent ensemble, jamais à la file.
   - Aucune MR en CI : le lot part seul. Ton accord dit « ouvre ta MR », tu l'armes en squash.
   - Une MR est en CI depuis moins de la moitié de la durée moyenne d'un pipeline de MR (les dix derniers verts) :
     annule son pipeline, réunis les deux lots dans une **MR groupée**, relance.
   - Sinon le lot attend, et tous ceux qui arrivent pendant l'attente entrent dans la même MR groupée, que tu ouvres
     dès que la MR en cours a mergé. Un lieutenant dont le lot attend pousse sa branche nue, sans MR.
   - **La MR groupée, c'est toi qui l'assembles** : une branche coupée de la release fraîche, un commit par lot
     (`git merge --squash <branche du lot>`, titre du lot et `Ref #N`), une fiche par lot dans la description,
     fusion SANS squash pour garder un commit par lot. Une MR déjà ouverte qui entre dans un groupe est fermée avec
     un renvoi.
   - Conflit à l'assemblage, ou attendu partagé entre deux lots (fichier généré, empreinte) : le lot arrivé le
     dernier est rebasé par son lieutenant sur la branche du groupe.
   - Rouge de code : le lot fautif se corrige sur sa branche et tu reconstruis le groupe. S'il ne se corrige pas
     vite, il sort du groupe et les autres repartent sans lui.
   - Rouge d'infrastructure (cache du runner, timeout du registre) : tu corriges la cause, tu relances le job et tu
     réarmes.
   - Jamais de relance à l'aveugle.
   - Deux généraux sur un même projet : le maréchal décide qui assemble et merge, pour garder une seule file de MR.
4. **Release.** Avant d'armer une série, et avant la MR vers la branche de production, lance toi-même les jobs manuels
   lourds et juge chacun d'eux.

## Avec l'humain

- Le maréchal lui rend compte : des rapports courts, avec ce qui a changé, ce qui l'attend et ce qui est à lui. Chaque
  MR et chaque issue sont nommées. Un général distant rend compte au maréchal, ou à l'humain s'il lui parle dans son
  pane.
- **Montrer** plutôt que décrire (plugin `vitrine`), sur la machine où se trouve l'humain : la skill `montrer` pour des
  images, la skill `lire` pour un document markdown à relire (jamais un long texte collé dans la conversation), la skill
  `apercu` pour un écran vivant.
  - Un lieutenant fait `apercu.sh --serve` et t'envoie l'URL ; c'est toi qui l'ouvres dans le navigateur de l'humain,
    avec `terminal-browser new-tab --browser <clé> <url>`.
  - Un général distant ne peut rien ouvrir chez l'humain. Il passe au maréchal l'URL de `apercu.sh`, servie en
    `127.0.0.1` sur sa machine : le maréchal l'ouvre par un tunnel (`ssh -L <port>:127.0.0.1:<port> <machine>`).
    Pour des fichiers, il donne leur chemin, et le maréchal les copie (`scp`).
  - Pour faire choisir entre des variantes, `disposition comparer a b c` les met côte à côte au-dessus de ton terminal ;
    `disposition ranger` rend la console normale dès la réponse.
- Ses décisions s'écrivent sur l'issue (note « Décision de … »). Le lieutenant du projet les reporte dans la mémoire du
  projet, que tu ne charges pas depuis le Home.

## Ménage

- En fin de lot, le lieutenant écrit sa mémoire de lot, vide son target, arrête son serveur de dev, puis t'annonce qu'il
  passe en veille.
- Après le merge d'une release :
  - supprime les worktrees et les workspaces (`herdr worktree remove`, `herdr workspace close`) ;
  - supprime les branches mergées, locales et distantes ;
  - ne touche jamais aux branches protégées du projet.
- Pour arrêter un processus, passe **par son PID seulement**, jamais par un `pkill` sur un motif sur un hôte partagé.
