import { expect, test } from 'claude-code/testing'

// Les hooks du test tiennent lieu de moteur : on note l'environnement qu'aurait chaque commande.
const COMPTES = ['claude-opus-5-5', 'claude-opus-5-5-coordinateur', 'claude-sonnet-5-5']
const moteur = (on: any, session: string, coordinateur = false) => {
  const env: Record<string, string | undefined> = { HOME: '/h' }
  const vus: string[] = []
  on('env.get', ($: any, e: any) => ({ value: env[e.name] }))
  on('env.set', ($: any, e: any) => { env[e.name] = e.value; return { value: {} } })
  on('fs.exists', ($: any, e: any) => ({
    value: COMPTES.some(c => e.path === `/h/.config/comptes-agents/${c}.gitconfig`)
      || (coordinateur && e.path === '/h/.local/state/comptes-agents/s1'),
  }))
  on('session.id', () => ({ value: 's1' }))
  on('session.model', () => ({ value: session }))
  on('agent.list', () => ({ value: [{ id: 'a1', description: '', type: 'general-purpose', status: 'running', cwd: '/', model: 'claude-sonnet-5-5' }] }))
  on('tool.run', { tool: 'Bash' }, ($: any, e: any) => {
    vus.push(`${env.AGENT_COMPTE ?? 'humain'}|${env.GIT_CONFIG_GLOBAL ?? '-'}|${env.GLAB_CONFIG_DIR ?? '-'}`)
    return { result: { stdout: 'ok', stderr: '', interrupted: false } }
  })
  return { env, vus }
}

test('la session et son sous-agent ont chacun leur compte, retiré après la commande', async ($, on) => {
  const { env, vus } = moteur(on, 'claude-opus-5-5[1m]')
  await $.tool.call({ tool: 'Bash', command: 'git commit -m x' })
  await $.tool.call({ tool: 'Bash', command: 'glab mr list', agentId: 'a1' } as never)
  expect(vus).toEqual([
    'claude-opus-5-5|/h/.config/comptes-agents/claude-opus-5-5.gitconfig|/h/.config/comptes-agents/glab',
    'claude-sonnet-5-5|/h/.config/comptes-agents/claude-sonnet-5-5.gitconfig|/h/.config/comptes-agents/glab',
  ])
  expect(env.AGENT_COMPTE).toBe(undefined)
  expect(env.GIT_CONFIG_GLOBAL).toBe(undefined)
  expect(env.GLAB_CONFIG_DIR).toBe(undefined)
})

test('le coordinateur a son compte, pas ses sous-agents, et ne touche pas aux protections', async ($, on) => {
  const { vus } = moteur(on, 'claude-opus-5-5', true)
  await $.tool.call({ tool: 'Bash', command: 'glab mr merge 3' })
  await $.tool.call({ tool: 'Bash', command: 'glab mr list', agentId: 'a1' } as never)
  expect(vus.map(v => v.split('|')[0])).toEqual(['claude-opus-5-5-coordinateur', 'claude-sonnet-5-5'])

  for (const command of ['glab api projects/1/protected_branches/master -X DELETE', 'glab api -X POST projects/1/protected_branches'])
    expect(JSON.stringify(await $.tool.call({ tool: 'Bash', command }))).toMatch(/protection des branches/)
  await $.tool.call({ tool: 'Bash', command: 'glab api projects/1/protected_branches' })
  expect(vus.length).toBe(3)
})

test('sans compte, signer est refusé et le reste passe', async ($, on) => {
  const { vus } = moteur(on, 'claude-opus-6')
  for (const command of ['git commit -m x', 'cd a && git -C b push', 'glab mr create'])
    expect(JSON.stringify(await $.tool.call({ tool: 'Bash', command }))).toMatch(/compte-agent creer claude-opus-6/)
  expect(vus).toEqual([])
  for (const command of ['git status', 'git log --oneline', 'ls', 'COMPTE_HUMAIN=1 glab mr merge 3'])
    await $.tool.call({ tool: 'Bash', command })
  const absent = 'claude-opus-6|/h/.config/comptes-agents/claude-opus-6.gitconfig|/h/.config/comptes-agents/glab'
  expect(vus).toEqual([absent, absent, absent, 'humain|-|-'])
})
