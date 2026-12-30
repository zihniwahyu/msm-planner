import type { AppState } from '../types'
import { STORAGE_KEY, createDefaultSetup } from './constants'
import { computeScheduleSummary } from './scheduler'

export function createInitialState(): AppState {
  const setup = createDefaultSetup()
  return {
    currentStep: 1,
    hasGeneratedTeams: false,
    setup,
    outfieldPlayers: [],
    gkPlayers: [],
    assignments: {},
    generatedSetup: null,
    scheduleConfig: {
      teamCount: setup.teamCount,
      matchesPerTeam: 3,
      startTime: '19:00',
      matchDurationMinutes: 15,
      breakMinutes: 2,
      useTimeLabels: true,
    },
    schedule: null,
    tacticsByTeam: {},
  }
}

export function loadState(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return createInitialState()
    const parsed = JSON.parse(raw) as Partial<AppState>
    const base = createInitialState()
    const scheduleConfig = { ...base.scheduleConfig, ...(parsed.scheduleConfig ?? {}) }
    let schedule = parsed.schedule ?? null
    // Upgrade older saved schedules missing sessionNumber / totalSessions
    if (schedule && (!schedule.totalSessions || schedule.matches.some((m) => !m.sessionNumber))) {
      const order = schedule.matches.map((m) => [m.homeTeamIndex, m.awayTeamIndex] as [number, number])
      schedule = computeScheduleSummary(order, scheduleConfig)
    }
    return {
      ...base,
      ...parsed,
      setup: { ...base.setup, ...(parsed.setup ?? {}) },
      scheduleConfig,
      schedule,
    }
  } catch {
    return createInitialState()
  }
}

export function saveState(state: AppState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Ignore storage quota errors
  }
}
