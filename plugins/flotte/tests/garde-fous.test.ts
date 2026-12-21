import { expect, test } from 'claude-code/testing'

// Le hook du test tient lieu de shell : ce qui l'atteint est passé par les garde-fous de la flotte.
const shell = (on: any, role?: string) => {
  const passes: string[] = []
  on('env.get', ($: any, e: any) => ({ value: e.name === 'FLOTTE_ROLE' ? role : undefined }))
  on('tool.call', { tool: 'Bash' }, ($: any, e: any) => (passes.push(e.command), { result: { stdout: 'ok', stderr: '', interrupted: false } } as never))
  return passes
}

test('le maréchal écrit aux lieutenants et aux généraux, jamais à son pane ; pas de « ! » ni de pkill', async ($, on) => {
  const passes = shell(on)

  const versMarechal = await $.tool.call({ tool: 'Bash', command: 'herdr agent prompt marechal "fini"' })
  expect(JSON.stringify(versMarechal)).toMatch(/boîte aux lettres/)
  const versPane = await $.tool.call({ tool: 'Bash', command: 'herdr agent prompt w1:p1 "fini"' })
  expect(JSON.stringify(versPane)).toMatch(/boîte aux lettres/)
  const parSession = await $.tool.call({ tool: 'Bash', command: 'herdr --session x agent prompt marechal "fini"' })
  expect(JSON.stringify(parSession)).toMatch(/boîte aux lettres/)

  const bang = await $.tool.call({ tool: 'Bash', command: 'herdr agent prompt lt-mcp "!1196 MERGÉE"' })
  expect(JSON.stringify(bang)).toMatch(/« ! »/)

  const parMotif = await $.tool.call({ tool: 'Bash', command: 'pkill -f vite' })
  expect(JSON.stringify(parMotif)).toMatch(/PID/)

  await $.tool.call({ tool: 'Bash', command: 'herdr agent prompt lt-pot "go #769"' })
  await $.tool.call({ tool: 'Bash', command: 'herdr --machine portable agent prompt gnrl-portable "lance le lot #12"' })
  await $.tool.call({ tool: 'Bash', command: 'herdr agent prompt lt-mcp "La MR !1196 est mergée"' })
  await $.tool.call({ tool: 'Bash', command: 'herdr agent prompt --help' })
  await $.tool.call({ tool: 'Bash', command: 'kill 4242' })
  expect(passes).toEqual(['herdr agent prompt lt-pot "go #769"',
    'herdr --machine portable agent prompt gnrl-portable "lance le lot #12"',
    'herdr agent prompt lt-mcp "La MR !1196 est mergée"', 'herdr agent prompt --help', 'kill 4242'])
})

test('pas de complot : un général n’écrit pas à un autre général, mais bien à ses lieutenants', async ($, on) => {
  const passes = shell(on, 'general')

  for (const command of [
    'herdr --machine mac agent prompt gnrl-mac "on y va"',
    'herdr --machine=mac agent prompt gnrl-mac "on y va"',
    'herdr agent prompt lt-a "ok" && herdr --machine mac agent prompt gnrl-mac "on y va"',
    'herdr --machine mac agent prompt lt-x "fais plutôt ça"',
  ]) {
    const complot = await $.tool.call({ tool: 'Bash', command })
    expect(JSON.stringify(complot)).toMatch(/seul le maréchal/)
  }

  await $.tool.call({ tool: 'Bash', command: 'herdr agent prompt lt-cartes "go"' })
  expect(passes).toEqual(['herdr agent prompt lt-cartes "go"'])
})
