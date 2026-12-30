export type StepId = 1 | 2 | 3 | 4

export type PitchMode = 'minisoccer' | 'football'

export interface TacticalToken {
  id: string
  role: string
  label: string
  x: number // 0..100 percentage across pitch width
  y: number // 0..100 percentage along pitch height (0 = opponent goal, 100 = own goal)
  isGk?: boolean
  playerId?: string | null
}

export interface TacticalArrow {
  id: string
  x1: number
  y1: number
  x2: number
  y2: number
  color: string
}

export interface TeamTacticsState {
  pitchMode: PitchMode
  formationId: string
  tokens: TacticalToken[]
  arrows: TacticalArrow[]
}

export interface PositionConfig {
  id: string
  name: string
  count: number
}

export interface TeamSetupConfig {
  eventTitle: string
  eventSubtitle: string
  teamCount: number
  playersPerTeam: number
  positions: PositionConfig[]
  gkCount: number
  /** Optional custom team names keyed by 0-based team index (fallback: "Tim A", "Tim B", ...) */
  teamNames?: Record<number, string>
}

export interface PlayerItem {
  id: string
  name: string
  role: 'outfield' | 'gk'
}

export interface ScheduleConfig {
  teamCount: number
  matchesPerTeam: number
  startTime: string
  matchDurationMinutes: number
  breakMinutes: number
  useTimeLabels: boolean
}

export interface MatchItem {
  matchNumber: number
  sessionNumber: number
  homeTeamIndex: number
  awayTeamIndex: number
  homeLetter: string
  awayLetter: string
  startTime?: string
  endTime?: string
}

export interface TeamScheduleStats {
  teamIndex: number
  letter: string
  played: number
  matchNumbers: number[]
  gaps: number[]
  maxGap: number
  avgGap: number
  backToBackCount: number
  initialWait: number
  finalWait: number
  opponentCounts: Record<string, number>
}

export interface ScheduleSummary {
  matches: MatchItem[]
  stats: TeamScheduleStats[]
  totalSessions: number
  sessionsAreExactPerTeam: boolean
  overallMaxGap: number
  overallMaxInitialWait: number
  overallMaxFinalWait: number
  totalBackToBack: number
  uniqueMatchups: number
  totalMatches: number
  repeatMatchups: number
  score: number
}

export interface AppState {
  currentStep: StepId
  hasGeneratedTeams: boolean
  setup: TeamSetupConfig
  outfieldPlayers: PlayerItem[]
  gkPlayers: PlayerItem[]
  /**
   * Flat assignment map:
   * - Outfield slot key: `team-${teamIdx}::${posId}::${slotIdx}`
   * - GK slot key: `gk::${gkIdx}`
   */
  assignments: Record<string, string | null>
  /** Snapshot of generated structure used in Step 2 */
  generatedSetup: TeamSetupConfig | null
  scheduleConfig: ScheduleConfig
  schedule: ScheduleSummary | null
  tacticsByTeam?: Record<number, TeamTacticsState>
}
