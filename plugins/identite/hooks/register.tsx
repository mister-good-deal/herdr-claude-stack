import type { Register } from 'claude-code'

// claude-opus-5-5[1m] et claude-haiku-4-5-20251001 : le compte ne garde ni la fenêtre de contexte, ni la date.
const enCompte = (modele: string) => modele.replace(/\[.*\]$/, '').replace(/-\d{8}$/, '')

// Ce qui signe ou s'authentifie : refusé tant que le modèle n'a pas de compte, au lieu de partir au nom de l'humain.
const SIGNE = /(^|[\s;&|(])(glab\s|git\s[^;&|]*\b(commit|push|merge|rebase|cherry-pick|revert|tag|am)\b)/

// Appels en cours : l'identité est retirée après le dernier, pour que les commandes `!` de l'humain restent les siennes.
let enCours = 0

export const register: Register = on => {
  // tool.run : la commande est déjà autorisée, donc ni les règles de permission ni les hooks du projet ne voient de différence.
  // ponytail: l'environnement est celui du processus ; deux agents de modèles différents qui lancent une commande à la même
  // milliseconde peuvent échanger leur nom. À passer dans la commande si ça se voit un jour.
  on('tool.run', { tool: 'Bash' }, async ($, e, next) => {
    const agent = e.agentId ? (await $.agent.list()).find(a => a.id === e.agentId) : undefined
    const compte = enCompte(agent?.model ?? await $.session.model())
    const config = `${await $.env.get('HOME')}/.config/comptes-agents/${compte}.gitconfig`

    if (!(await $.fs.exists(config))) {
      if (SIGNE.test(e.command) && !e.command.includes('COMPTE_HUMAIN=1')) {
        return {
          deny: `identite : ${compte} n'a pas de compte sur cette machine. Demande à l'humain son accord, puis lance `
            + `« compte-agent creer ${compte} ».`,
        }
      }
      return next(e)
    }

    enCours++
    try {
      await $.env.set('AGENT_COMPTE', compte)
      await $.env.set('GIT_CONFIG_GLOBAL', config)
      return await next(e)
    } finally {
      if (--enCours === 0) {
        await $.env.set('AGENT_COMPTE', undefined)
        await $.env.set('GIT_CONFIG_GLOBAL', undefined)
      }
    }
  }).catch(($, e, next) => next(e)) // une identité cassée ne bloque pas le shell
}
