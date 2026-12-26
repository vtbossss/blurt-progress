import type { Phase, Progress } from '../types'

/** Phases 0 to 5 are the demo. Later ones are extras, so they do not count. */
const LAST_DEMO_PHASE = 5

type Step = { id: string; title: string; isDone: boolean }

/** Read the ticks in docs/plans/backend.md or frontend.md. Null when it has no steps. */
export function parsePlan(markdown: string): Progress | null {
  const phases: Phase[] = []
  const steps: Step[] = []
  let phase: Phase | null = null

  for (const line of markdown.split('\n')) {
    const heading = /^# (?:Phase (\d+): (.+))?/.exec(line)
    if (heading) {
      const number = Number(heading[1] ?? NaN)
      phase =
        number <= LAST_DEMO_PHASE
          ? { number, name: (heading[2] ?? '').trim(), done: 0, total: 0 }
          : null
      if (phase) phases.push(phase)
      continue
    }

    const step = /^- \[([ xX])\] (\d+\.\d+) (.+)/.exec(line)
    if (!phase || !step) continue
    const isDone = step[1] !== ' '
    phase.total += 1
    if (isDone) phase.done += 1
    steps.push({ id: step[2] ?? '', title: shorten(step[3] ?? ''), isDone })
  }

  if (steps.length === 0) return null
  const next = findNext(markdown, steps)
  return {
    phases,
    done: steps.filter(step => step.isDone).length,
    total: steps.length,
    next: next && { id: next.id, title: next.title },
  }
}

/** The step "Where we are" names after "Next:", or the first one not ticked. */
function findNext(markdown: string, steps: Step[]): Step | null {
  const where = /^## Where we are$([\s\S]*?)^## /m.exec(markdown)?.[1] ?? ''
  const id = /\bNext:[\s\S]*?\((\d+\.\d+)\)/.exec(where)?.[1]
  const named = steps.findIndex(step => step.id === id)
  const open = (step: Step) => !step.isDone
  return steps.slice(Math.max(named, 0)).find(open) ?? steps.find(open) ?? null
}

/** The first few words of a step, without Markdown. */
function shorten(text: string): string {
  const plain = text.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[`*]/g, '')
  return (plain.split(/[:.,](?:\s|$)/)[0] ?? plain).trim()
}
