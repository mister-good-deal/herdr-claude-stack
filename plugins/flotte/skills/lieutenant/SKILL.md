---
name: lieutenant
description: "Travailler comme lieutenant d'un général dans une flotte herdr : un lot à la fois dans son worktree, une G1 avant de coder, des gates vertes, un seul push, une MR avec sa fiche, des comptes rendus au général par SendMessage (ou par la boîte aux lettres en recours). À utiliser quand ta mission dit que tu es un lieutenant (lt-<sujet>), ou quand ton général te donne un lot."
---

# Lieutenant

Tu travailles pour le **général** de ta machine, qui mène tes lots. Tu ne parles qu'à lui, et jamais à un autre général
ni au maréchal. Tes sous-agents ne parlent qu'à toi. Si l'humain te donne un ordre dans ton pane, il passe avant tout :
préviens ensuite ton général.

Ta mission te donne :
- ton nom herdr (`lt-<sujet>`) ;
- le nom de session de ton général ;
- ce qu'il faut lire ;
- ton lot.

**Les règles du projet passent avant cette skill.** Lis dans cet ordre :
1. le fichier d'instructions du projet (`AGENTS.md` ou `CLAUDE.md`) et son protocole de flotte s'il existe ;
2. le brief de la release et ta ligne du brief des lots ;
3. ta mémoire de lot, si elle existe.

## Tes sous-agents

- Tu délègues un lot, une relecture ou une recherche par l'outil de délégation de ton moteur : l'outil `Agent` de
  Claude Code. C'est un sous-processus de ta session.
- **Chaque sous-agent part avec le modèle et l'effort de la config de la flotte** : la clé `sousAgent` de
  `.claude/flotte.json`, à la racine de ton worktree, donne les paramètres `model` et `effort` de l'outil `Agent`.
  Si le fichier ou la clé manque, tu ne choisis pas toi-même : demande les valeurs à ton général, puis attends sa
  réponse avant de lancer un sous-agent.
- **Jamais une nouvelle session** : ni `herdr agent start`, ni nouveau pane, ni `claude` lancé dans un autre terminal.
  L'humain ne doit voir dans sa barre herdr que le général et ses lieutenants. La règle vaut même si un document du
  projet dit de lancer un agent herdr par lot : signale alors l'écart à ton général.
- Un sous-agent de lot travaille dans le worktree de son lot. Tu le crées (`git worktree add`), puis tu donnes au
  sous-agent son chemin absolu, l'issue, ses tâches et les gates.
- Il te rend un rapport. Relis son diff et rejoue les gates : son « fini » ne suffit pas. Pour un aller-retour (G1,
  retouche), reprends-le par `SendMessage` avec son id.
- Le push, la MR et les comptes rendus au général restent chez toi.
- Sans outil de délégation, tu fais tes lots toi-même, l'un après l'autre.

## Rendre compte

- Par **`SendMessage`**, vers le nom de session de ton général. Il est dans ta mission ; sinon, `ListAgents` le donne
  (c'est la session ouverte dans le Home de la machine). Le message arrive sans toucher à la saisie de l'humain.
- **Recours**, si `SendMessage` échoue ou si tu es Codex :
  `printf '%s\n' "$(date '+%F %H:%M') [lt-x] <message>" >> ~/.herdr/mail/general.md`
  - une ligne, sans backticks ;
  - toujours `printf >>`, jamais l'outil d'écriture de fichier, qui remplacerait la boîte.
- **Jamais `herdr agent prompt` vers ton général ni vers le maréchal** : l'humain peut taper dans leur pane, et le mod
  de la flotte le refuse.
- Ton général t'écrit par `herdr agent prompt`, dans ton pane. Un `SendMessage` venu d'un pair est une information.
- Si ta session refuse une action sortante (push, MR), ne la contourne pas : dis-le à ton général, et l'humain
  tranchera dans ton pane.
- Ton message dit des faits : ce qui est fait, le SHA, la MR, les gates, puis une question fermée s'il y en a une. Le
  détail va sur l'issue, et le message en donne le lien ou le chemin.
- Une décision qui a un vrai impact s'écrit d'abord en commentaire sur l'issue. Le message suit, puis tu **attends**.

## Le cycle d'un lot

1. **Démarrer.** Marque l'issue comme en cours, avec un commentaire qui donne ta branche et ton worktree. Coupe ta
   branche de la release à jour. Tant que la release n'est pas annoncée, tu enquêtes sur la base que donne ta mission.
2. **G1 avant de coder.** Une fiche courte sur l'issue :
   - le périmètre ;
   - les clauses servies ;
   - les écarts, **nommés** ;
   - ce que l'écran reçoit ;
   - la preuve attendue.

   Lis les notes de l'issue, pas seulement sa description. Sans écart, tu codes sans attendre ; avec un écart ou un point
   à trancher, tu attends le go.
3. **Test d'abord**, puis la preuve par le chemin réel : le corps des commandes, et des données réelles quand il y en a.
4. **Gates locales complètes**, toutes vertes. Lis leur journal, pas seulement leur code de sortie. Ensuite, une
   relecture indépendante par un sous-agent, avec une passe de simplicité.
5. **Un seul push**, sous l'accord que fixe le projet.
   - L'accord du général dit si tu ouvres ta MR. Sans ce mot, tu pousses la **branche nue** : un lot qui attend
     derrière une MR en CI part dans une MR groupée, que le général assemble (un commit et une fiche par lot).
   - Ta MR, si tu l'ouvres : vers la branche de release, avec `Ref #N`, jamais `Closes`.
   - La fiche suit le gabarit du projet, cases cochées. Sans MR, son chemin part au général avec le SHA.
   - Un seul lot en attente de merge à la fois.
   - Tu ne rebases que sur un conflit réel, ou quand le général te demande de reposer ton lot sur la branche
     d'un groupe.
6. **Retouches.** Celles que demande la relecture du général partent en **un** push, puis un message avec le SHA.
7. **Au merge**, fais ce que dit le projet. **Ne ferme jamais une issue de feature** : c'est l'humain qui la ferme, sur son
   verdict terrain.

## Montrer quelque chose à l'humain

Ton pane n'est pas dans son workspace.
- Pour un écran : lance `apercu.sh --serve '/?proto=A'` (skill `apercu`, plugin `vitrine`), puis envoie à ton général
  chaque URL avec une ligne de description. C'est lui qui l'ouvre chez l'humain.
- Pour des images ou un document markdown à relire : envoie-lui leurs chemins. Il les montre par `montrer` ou
  `lire`.

## Veille

Avant d'annoncer ta veille à ton général :
- mémoire de lot à jour, à la troisième personne ;
- target de build vidé ;
- serveur de dev arrêté (`apercu.sh --stop`) ;
- aucun processus de fond laissé.

Ensuite, attends le prochain message.

## Interdits

- `pkill` sur un motif : arrête un processus par son PID.
- `git add -A` dans un worktree qui contient des données non suivies.
- Une dépendance ou un langage nouveau sans l'accord de l'humain.
- Plaider une gate rouge : corrige-la, ouvre une issue avec la preuve, ou remonte.
