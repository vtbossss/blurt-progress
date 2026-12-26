import { expect, mock, test } from 'claude-code/testing'

const BAND = {
  plugin: 'blurt-progress',
  component: 'AbovePrompt',
  requestId: 'above-prompt',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: false,
    maxRows: 20,
    bodyColumns: 100,
    scroll: { offset: 0, bodyRows: 20 },
    view: {},
  },
} as const

const plan = (tick: string, next = '1.2') => `# Backend plan

## Where we are

- **Working on:** phase 1. Next: the
  server (${next})

## Need from the other side

- [x] This is not a step

# Phase 0: Set up

- [x] 0.1 Agree on the [API](x.md)
- [ ] 0.2 Test it: on a fresh laptop

# Phase 1: Speak

- [x] 1.1 One
- [${tick}] 1.2 Put it online with \`make deploy\`: VM and domain
- [ ] 1.3 Three

# Phase 6: Sharing card

- [ ] 6.1 An extra

## Log
`

test('the bar follows the plan as steps are ticked', async ($, on) => {
  const clock = mock.clock(on)
  let file: string | null = plan(' ')
  let mtimeMs = 1
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('fs.exists', (_, e) => ({ value: e.path === '/blurt/docs/plans/backend.md' }))
  on('fs.stat', () => {
    if (file === null) throw new Error('missing')
    return { value: { kind: 'file', size: file.length, mtimeMs, isLink: false } }
  })
  on('fs.read', () => ({ value: file ?? '' }))

  await $.session.start({ cwd: '/blurt', surface: 'desktop', isInteractive: true })

  for (const surface of ['desktop', 'terminal', 'vscode', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BAND, surface })
    expect((await ui.find({ type: 'Text', text: /Next/ }))?.text).toBe(
      'Now in phase 1: Speak. Next: 1.2 Put it online with make deploy',
    )
    await ui.unmount()
  }

  const ui = await $.ui.mount({ ...BAND, surface: 'mobile' })
  const bars = async () => (await ui.findAll({ type: 'Progress' })).map(bar => bar.props.valueText)
  expect(await bars()).toEqual(['40% · 2 of 5 steps'])

  file = plan('x')
  mtimeMs = 2
  await clock.advance(3000)
  expect(await bars()).toEqual(['60% · 3 of 5 steps'])
  expect((await ui.find({ type: 'Text', text: /Next/ }))?.text).toBe(
    'Now in phase 1: Speak. Next: 1.3 Three',
  )

  await ui.press({ key: 'details' })
  expect(await bars()).toEqual(['60% · 3 of 5 steps', '1 of 2', '2 of 3'])

  file = null
  await clock.advance(3000)
  expect(await ui.find({ type: 'Progress' })).toBeUndefined()
  await ui.unmount()
})

test('the frontend side follows its own plan, from a folder inside the repo',
  { options: { side: 'frontend' } },
  async ($, on) => {
    mock.clock(on)
    const path = '/blurt/docs/plans/frontend.md'
    // No "Next:" in this plan, so the bar takes the first open step
    const file = plan(' ').replace('Next: the\n  server (1.2)', 'not started')
    on('session.start', (_, e) => ({ cwd: e.cwd }))
    on('fs.exists', (_, e) => ({ value: e.path === path }))
    on('fs.stat', (_, e) => {
      expect(e.path).toBe(path)
      return { value: { kind: 'file', size: file.length, mtimeMs: 1, isLink: false } }
    })
    on('fs.read', () => ({ value: file }))

    await $.session.start({ cwd: '/blurt/apps/client', surface: 'desktop', isInteractive: true })

    const ui = await $.ui.mount({ ...BAND, surface: 'mobile' })
    expect((await ui.find({ type: 'Progress' }))?.props.label).toBe('Blurt frontend')
    expect((await ui.find({ type: 'Text', text: /Next/ }))?.text).toBe(
      'Now in phase 0: Set up. Next: 0.2 Test it',
    )
    await ui.unmount()
  },
)
