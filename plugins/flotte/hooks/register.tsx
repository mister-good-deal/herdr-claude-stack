import type { Register } from 'claude-code'

// Chaque `herdr … agent prompt` de la commande. 1 : les options entre herdr et agent (--machine=mac, --session x) ;
// 2 : la cible ; 3 : un message qui commence par « ! », que le pane visé lancerait comme commande shell au lieu de le
// donner à lire à Claude.
const PROMPT = /\bherdr\b([^;&|\n]*?)\bagent\s+prompt\s+["']?([^\s"']+)["']?(\s+["']?\s*!)?/g
const PAR_MOTIF = /(^|[\s;&|(])(pkill|killall)\b/

export const register: Register = on => {
  // Garde-fous : un prompt herdr vise un lieutenant, ou un général quand c'est le maréchal qui écrit ; il ne commence pas
  // par « ! » ; un processus ne s'arrête que par son PID.
  on('tool.call', { tool: 'Bash' }, async ($, e, next) => {
    for (const [, options, cible, bang] of e.command.matchAll(PROMPT)) {
      if (cible === '-h' || cible === '--help') continue
      if (!cible.startsWith('lt-') && !cible.startsWith('gnrl-')) {
        return {
          deny: `flotte : herdr agent prompt vise un lieutenant (lt-…) ou un général (gnrl-…), jamais « ${cible} ». `
            + 'Le pane du maréchal est celui où l’humain tape : écris-lui par la boîte aux lettres, ou par SendMessage en local.',
        }
      }
      // Les lanceurs posent FLOTTE_ROLE dans la session d'un général ou d'un lieutenant ; le maréchal n'en a pas. Hors du
      // maréchal, personne n'écrit à un général ni à une autre machine.
      if (cible.startsWith('gnrl-') || /--machine\b/.test(options)) {
        const role = await $.env.get('FLOTTE_ROLE')
        if (role) {
          return {
            deny: `flotte : seul le maréchal écrit à un général ou à une autre machine, et tu es ${role}. `
              + 'Rends compte à ton chef, qui transmettra.',
          }
        }
      }
      if (bang) {
        return { deny: 'flotte : un prompt herdr ne commence jamais par « ! », qui le lance comme commande shell. Écris « La MR 1196… ».' }
      }
    }
    if (PAR_MOTIF.test(e.command)) {
      return { deny: 'flotte : arrête un processus par son PID (kill <pid>), jamais par un motif (pkill, killall).' }
    }

    return next(e)
  }).catch(($, e, next) => next(e)) // un garde-fou cassé ne bloque pas le shell : les hooks du projet restent la barrière
}
