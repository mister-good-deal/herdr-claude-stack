import type { Register } from 'claude-code'

// claude-opus-5-5[1m] et claude-haiku-4-5-20251001 : le compte ne garde ni la fenêtre de contexte, ni la date.
const enCompte = (modele: string) => modele.replace(/\[.*\]$/, '').replace(/-\d{8}$/, '')

// Ce qui signe ou s'authentifie : refusé tant que le modèle n'a pas de compte, au lieu de partir au nom de l'humain.
const SIGNE = /(^|[\s;&|(])(glab\s|git\s[^;&|]*\b(commit|push|merge|rebase|cherry-pick|revert|tag|am)\b)/

// Un Maintainer peut retirer la protection qui réserve master à l'humain : GitLab ne l'empêche pas, ce garde-fou si.
const DEPROTEGE = /protected_branches[\s\S]*(-X|--method|-f|-F|--field|--raw-field|--input)\b|(-X|--method)[\s\S]*protected_branches/

// Appels en cours : l'identité est retirée après le dernier, pour que les commandes `!` de l'humain restent les siennes.
let enCours = 0

export const register: Register = on => {
  // tool.run : la commande est déjà autorisée, donc ni les règles de permission ni les hooks du projet ne voient de différence.
  // ponytail: l'environnement est celui du processus ; deux agents de modèles différents qui lancent une commande à la même
  // milliseconde peuvent échanger leur nom. À passer dans la commande si ça se voit un jour.
  on('tool.run', { tool: 'Bash' }, async ($, e, next) => {
    const agent = e.agentId ? (await $.agent.list()).find(a => a.id === e.agentId) : undefined
    const home = await $.env.get('HOME')
    const modele = enCompte(agent?.model ?? await $.session.model())
    // Le rôle de coordinateur est celui de la session : ses sous-agents gardent leur compte ordinaire.
    const coordonne = !e.agentId && await $.fs.exists(`${home}/.local/state/comptes-agents/${await $.session.id()}`)
    const compte = coordonne ? `${modele}-coordinateur` : modele
    const config = `${home}/.config/comptes-agents/${compte}.gitconfig`

    if (!(await $.fs.exists(config))) {
      if (e.command.includes('COMPTE_HUMAIN=1')) return next(e)
      if (SIGNE.test(e.command)) {
        return {
          deny: `identite : ${compte} n'a pas de compte sur cette machine. Demande à l'humain son accord, puis lance `
            + `« compte-agent creer ${modele}${coordonne ? ' coordinateur' : ''} ».`,
        }
      }
      // Le reste passe, avec la config absente : un script qui commite ou appelle glab échoue, lui aussi.
    }

    if (DEPROTEGE.test(e.command) && !e.command.includes('COMPTE_HUMAIN=1')) {
      return { deny: "identite : la protection des branches est à l'humain. Demande-lui de la changer." }
    }

    enCours++
    try {
      await $.env.set('AGENT_COMPTE', compte)
      await $.env.set('GIT_CONFIG_GLOBAL', config)
      // Un faux jeton, que seul le shim remplace par le bon. Sans lui (session ouverte avant le plugin, /usr/bin/glab appelé
      // à la main), glab répond 401 au lieu d'agir sous le compte de l'humain : cette variable passe avant sa config et
      // avant son trousseau.
      await $.env.set('GITLAB_TOKEN', 'sans-compte')
      return await next(e)
    } finally {
      if (--enCours === 0) {
        await $.env.set('AGENT_COMPTE', undefined)
        await $.env.set('GIT_CONFIG_GLOBAL', undefined)
        await $.env.set('GITLAB_TOKEN', undefined)
      }
    }
  }).catch(($, e, next) => next(e)) // une identité cassée ne bloque pas le shell
}
