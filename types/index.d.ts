export type Phase = { number: number; name: string; done: number; total: number }

export type Progress = {
  /** Phases 0 to 5, the hackathon demo. */
  phases: Phase[]
  done: number
  total: number
  /** The step to do next, or null when every step is ticked. */
  next: { id: string; title: string } | null
}

declare module 'claude-code' {
  interface PluginState {
    'blurt-progress': { progress: Shaped<Progress | null>; isOpen: boolean }
  }
}
