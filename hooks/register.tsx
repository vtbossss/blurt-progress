import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import { parsePlan } from './plan'

const CHECK_EVERY_MS = 3000

const progress = atom({ plugin: 'blurt-progress', key: 'progress' } as const, null, {
  shape: 'progress-1',
})
const isOpen = atom({ plugin: 'blurt-progress', key: 'isOpen' } as const, false)

/** The plan in this folder or one above it, so a session in apps/client finds it too. */
async function findPlan(
  exists: (path: string) => Promise<boolean>,
  cwd: string,
  plan: string,
): Promise<string> {
  for (let folder = cwd; folder !== ''; folder = folder.slice(0, folder.lastIndexOf('/'))) {
    if (await exists(`${folder}/${plan}`)) return `${folder}/${plan}`
  }
  return `${cwd}/${plan}`
}

export const register: Register = (on, options) => {
  const side = options.side === 'frontend' ? 'frontend' : 'backend'

  on('session.start', async ($, e, next) => {
    const path = await findPlan(
      file => $.fs.exists(file),
      e.cwd,
      `docs/plans/${side}.md`,
    )
    let seen = ''
    let isBusy = false

    const refresh = async () => {
      if (isBusy) return
      isBusy = true
      try {
        const { size, mtimeMs } = await $.fs.stat(path)
        const version = `${size} ${mtimeMs}`
        if (version !== seen) {
          const found = parsePlan(await $.fs.read(path))
          await update($, progress, () => found)
          seen = version
        }
      } catch {
        // No plan here, so there is nothing to show
        if (seen !== 'none') await update($, progress, () => null)
        seen = 'none'
      } finally {
        isBusy = false
      }
    }

    await refresh()
    $.clock.every(CHECK_EVERY_MS, () => void refresh())

    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const now = await read($, progress)
    if (e.props.hasSurvey || now === null) return next(e)

    const { Box, Button, Progress, Text } = $.ui.resolve(e)
    const isExpanded = await read($, isOpen)
    const percent = Math.floor((now.done / now.total) * 100)
    const step = now.next
    const phase = now.phases.find(one => String(one.number) === step?.id.split('.')[0])

    return (
      <Box flexDirection="column" gap="xs">
        <Box gap="md" alignItems="center">
          <Box flexGrow={1}>
            <Progress
              label={`Blurt ${side}`}
              value={now.done}
              max={now.total}
              valueText={`${percent}% · ${now.done} of ${now.total} steps`}
            />
          </Box>
          <Button
            key="details"
            label={isExpanded ? 'Hide phases' : 'Show phases'}
            onPress={() => update($, isOpen, open => !open)}
          />
        </Box>
        {isExpanded &&
          now.phases.map(one => (
            <Progress
              label={`${one.number}. ${one.name}`}
              value={one.done}
              max={one.total}
              valueText={one.done === one.total ? 'Done' : `${one.done} of ${one.total}`}
            />
          ))}
        <Text dimColor size="caption">
          {step
            ? `Now in phase ${phase?.number}: ${phase?.name}. Next: ${step.id} ${step.title}`
            : 'Every step for the demo is done'}
        </Text>
      </Box>
    )
  })
}
