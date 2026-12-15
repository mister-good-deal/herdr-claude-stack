import { expect, test } from 'claude-code/testing'

// Les hooks du test tiennent lieu de moteur : on note l'environnement qu'aurait chaque commande.
const COMPTES = ['claude-opus-5-5', 'claude-sonnet-5-5']
const moteur = (on: any, session: string) => {
  const env: Record<string, string | undefined> = { HOME: '/h' }
  const vus: string[] = []
  on('env.get', ($: any, e: any) => ({ value: env[e.name] }))
  on('env.set', ($: any, e: any) => { env[e.name] = e.value; return { value: {} } })
  on('fs.exists', ($: any, e: any) => ({ value: COMPTES.some(c => e.path === `/h/.config/comptes-agents/${c}.gitconfig`) }))
  on('session.model', () => ({ value: session }))
  on('agent.list', () => ({ value: [{ id: 'a1', description: '', type: 'general-purpose', status: 'running', cwd: '/', model: 'claude-sonnet-5-5' }] }))
  on('tool.run', { tool: 'Bash' }, ($: any, e: any) => {
    vus.push(`${env.AGENT_COMPTE ?? 'humain'}|${env.GIT_CONFIG_GLOBAL ?? '-'}`)
    return { result: { stdout: 'ok', stderr: '', interrupted: false } }
  })
  return { env, vus }
}

test('la session et son sous-agent ont chacun leur compte, retiré après la commande', async ($, on) => {
  const { env, vus } = moteur(on, 'claude-opus-5-5[1m]')
  await $.tool.call({ tool: 'Bash', command: 'git commit -m x' })
  await $.tool.call({ tool: 'Bash', command: 'glab mr list', agentId: 'a1' } as never)
  expect(vus).toEqual([
    'claude-opus-5-5|/h/.config/comptes-agents/claude-opus-5-5.gitconfig',
    'claude-sonnet-5-5|/h/.config/comptes-agents/claude-sonnet-5-5.gitconfig',
  ])
  expect(env.AGENT_COMPTE).toBe(undefined)
  expect(env.GIT_CONFIG_GLOBAL).toBe(undefined)
})

test('sans compte, signer est refusé et le reste passe', async ($, on) => {
  const { vus } = moteur(on, 'claude-opus-6')
  for (const command of ['git commit -m x', 'cd a && git -C b push', 'glab mr create'])
    expect(JSON.stringify(await $.tool.call({ tool: 'Bash', command }))).toMatch(/compte-agent creer claude-opus-6/)
  expect(vus).toEqual([])
  for (const command of ['git status', 'git log --oneline', 'ls', 'COMPTE_HUMAIN=1 glab mr merge 3'])
    await $.tool.call({ tool: 'Bash', command })
  expect(vus).toEqual(['humain|-', 'humain|-', 'humain|-', 'humain|-'])
})
