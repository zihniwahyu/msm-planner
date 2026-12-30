import type {
  MatchItem,
  ScheduleConfig,
  ScheduleSummary,
  TeamScheduleStats,
} from '../types'
import { getTeamDisplayName, getTeamLetter } from './constants'

type Edge = [number, number]

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

function mod(n: number, m: number): number {
  return ((n % m) + m) % m
}

/**
 * Generates K randomized perfect matchings (sessions) for EVEN teamCount.
 * Each session contains EXACTLY teamCount / 2 matches and EVERY team plays
 * EXACTLY ONCE per session.
 */
function buildEvenSessions(teamCount: number, matchesPerTeam: number): Edge[][] {
  const perm = shuffle(Array.from({ length: teamCount }, (_, i) => i))

  if (teamCount === 2) {
    return Array.from({ length: matchesPerTeam }, () => [[perm[0], perm[1]] as Edge])
  }

  const ringSize = teamCount - 1
  const apex = teamCount - 1
  const baseRounds: Edge[][] = []

  for (let r = 0; r < ringSize; r++) {
    const roundEdges: Edge[] = []
    roundEdges.push([perm[apex], perm[r]])
    for (let d = 1; d <= (ringSize - 1) / 2; d++) {
      const a = mod(r + d, ringSize)
      const b = mod(r - d, ringSize)
      roundEdges.push([perm[a], perm[b]])
    }
    baseRounds.push(shuffle(roundEdges))
  }

  const sessions: Edge[][] = []
  const fullSets = Math.floor(matchesPerTeam / ringSize)
  const remainder = matchesPerTeam % ringSize

  for (let s = 0; s < fullSets; s++) {
    for (const roundEdges of shuffle(baseRounds)) {
      sessions.push(
        shuffle(roundEdges).map((e) => (Math.random() < 0.5 ? ([e[0], e[1]] as Edge) : ([e[1], e[0]] as Edge)))
      )
    }
  }

  const chosenRounds = shuffle(baseRounds).slice(0, remainder)
  for (const roundEdges of chosenRounds) {
    sessions.push(
      shuffle(roundEdges).map((e) => (Math.random() < 0.5 ? ([e[0], e[1]] as Edge) : ([e[1], e[0]] as Edge)))
    )
  }

  return sessions
}

/**
 * Generates a randomized multiset of edges for ODD teamCount (where matchesPerTeam is even)
 * using Walecki Hamiltonian cycle decomposition so EVERY team has exact degree matchesPerTeam.
 */
function buildOddEdges(teamCount: number, matchesPerTeam: number): Edge[] {
  const perm = shuffle(Array.from({ length: teamCount }, (_, i) => i))
  const edges: Edge[] = []

  const p = (teamCount - 1) / 2
  const ringSize = teamCount - 1 // 2p
  const apex = teamCount - 1 // 2p
  const cycles: Edge[][] = []

  for (let k = 0; k < p; k++) {
    const seq: number[] = [apex]
    seq.push(mod(0 + k, ringSize))
    for (let step = 1; step < p; step++) {
      seq.push(mod(step + k, ringSize))
      seq.push(mod(ringSize - step + k, ringSize))
    }
    seq.push(mod(p + k, ringSize))

    const cycleEdges: Edge[] = []
    for (let i = 0; i < seq.length; i++) {
      const u = seq[i]
      const v = seq[(i + 1) % seq.length]
      cycleEdges.push([perm[u], perm[v]])
    }
    cycles.push(cycleEdges)
  }

  const cyclesNeeded = matchesPerTeam / 2
  const fullSets = Math.floor(cyclesNeeded / p)
  const remainder = cyclesNeeded % p

  for (let s = 0; s < fullSets; s++) {
    for (const cyc of shuffle(cycles)) {
      for (const e of cyc) edges.push(Math.random() < 0.5 ? e : [e[1], e[0]])
    }
  }

  const chosenCycles = shuffle(cycles).slice(0, remainder)
  for (const cyc of chosenCycles) {
    for (const e of cyc) edges.push(Math.random() < 0.5 ? e : [e[1], e[0]])
  }

  return shuffle(edges)
}

interface Evaluation {
  score: number
  maxGap: number
  maxInitialWait: number
  maxFinalWait: number
  totalBackToBack: number
}

function evaluateOrder(order: Edge[], teamCount: number): Evaluation {
  const m = order.length
  const lastIdx = new Int32Array(teamCount)
  lastIdx.fill(-1)

  let maxGap = 0
  let maxInitialWait = 0
  let maxFinalWait = 0
  let totalBackToBack = 0
  let sumGapSq = 0
  let sumEndSq = 0

  for (let t = 0; t < m; t++) {
    const [a, b] = order[t]
    if (lastIdx[a] === -1) {
      if (t > maxInitialWait) maxInitialWait = t
      sumEndSq += t * t
    } else {
      const gap = t - lastIdx[a] - 1
      if (gap === 0) totalBackToBack++
      if (gap > maxGap) maxGap = gap
      sumGapSq += gap * gap
    }
    lastIdx[a] = t

    if (lastIdx[b] === -1) {
      if (t > maxInitialWait) maxInitialWait = t
      sumEndSq += t * t
    } else {
      const gap = t - lastIdx[b] - 1
      if (gap === 0) totalBackToBack++
      if (gap > maxGap) maxGap = gap
      sumGapSq += gap * gap
    }
    lastIdx[b] = t
  }

  for (let u = 0; u < teamCount; u++) {
    if (lastIdx[u] !== -1) {
      const finalWait = m - 1 - lastIdx[u]
      if (finalWait > maxFinalWait) maxFinalWait = finalWait
      sumEndSq += finalWait * finalWait
    }
  }

  const maxEndWait = Math.max(maxInitialWait, maxFinalWait)
  const score =
    totalBackToBack * 10000 +
    maxGap * maxGap * 550 +
    maxGap * 320 +
    maxEndWait * maxEndWait * 420 +
    maxEndWait * 220 +
    sumGapSq * 12 +
    sumEndSq * 10

  return { score, maxGap, maxInitialWait, maxFinalWait, totalBackToBack }
}

/**
 * Optimizes match ordering WITHIN each session (preserving exact 1 match/team/session)
 * so transitions across sessions have 0 back-to-back and maxGap stays minimal.
 */
function optimizeSessionsOrder(
  initialSessions: Edge[][],
  teamCount: number,
  iterations: number
): { sessions: Edge[][]; eval: Evaluation } {
  const sessions = initialSessions.map((s) => s.map((e) => [e[0], e[1]] as Edge))
  const flatten = (ss: Edge[][]) => {
    const out: Edge[] = []
    for (const s of ss) for (const e of s) out.push(e)
    return out
  }

  const sessionCount = sessions.length
  const matchPerSession = sessions[0]?.length ?? 0

  let currentEval = evaluateOrder(flatten(sessions), teamCount)
  let best = sessions.map((s) => s.map((e) => [e[0], e[1]] as Edge))
  let bestEval = currentEval

  if (sessionCount === 0 || matchPerSession <= 1) {
    return { sessions: best, eval: bestEval }
  }

  for (let step = 0; step < iterations; step++) {
    const doSessionSwap = sessionCount >= 2 && Math.random() < 0.25
    let undo: () => void

    if (doSessionSwap) {
      const s1 = Math.floor(Math.random() * sessionCount)
      let s2 = Math.floor(Math.random() * (sessionCount - 1))
      if (s2 >= s1) s2++
      const tmp = sessions[s1]
      sessions[s1] = sessions[s2]
      sessions[s2] = tmp
      undo = () => {
        const t = sessions[s1]
        sessions[s1] = sessions[s2]
        sessions[s2] = t
      }
    } else {
      const s = Math.floor(Math.random() * sessionCount)
      const i = Math.floor(Math.random() * matchPerSession)
      let j = Math.floor(Math.random() * (matchPerSession - 1))
      if (j >= i) j++
      const tmp = sessions[s][i]
      sessions[s][i] = sessions[s][j]
      sessions[s][j] = tmp
      undo = () => {
        const t = sessions[s][i]
        sessions[s][i] = sessions[s][j]
        sessions[s][j] = t
      }
    }

    const nextEval = evaluateOrder(flatten(sessions), teamCount)
    const temp = 12 * (1 - step / iterations) + 0.05
    const delta = nextEval.score - currentEval.score

    if (delta <= 0 || Math.random() < Math.exp(-delta / (temp * 12))) {
      currentEval = nextEval
      if (nextEval.score < bestEval.score) {
        best = sessions.map((s) => s.map((e) => [e[0], e[1]] as Edge))
        bestEval = nextEval
      }
    } else {
      undo()
    }
  }

  return { sessions: best, eval: bestEval }
}

function buildGreedyOrder(edges: Edge[], teamCount: number): Edge[] {
  const remaining = shuffle(edges)
  const order: Edge[] = []
  const lastIdx = new Int32Array(teamCount)
  lastIdx.fill(-1)
  const remainingDegree = new Int32Array(teamCount)
  for (const [a, b] of remaining) {
    remainingDegree[a]++
    remainingDegree[b]++
  }

  const m = remaining.length
  for (let t = 0; t < m; t++) {
    let bestIdx = 0
    let bestPriority = -Infinity

    for (let i = 0; i < remaining.length; i++) {
      const [a, b] = remaining[i]
      const waitA = lastIdx[a] === -1 ? t + 1.5 : t - lastIdx[a] - 1
      const waitB = lastIdx[b] === -1 ? t + 1.5 : t - lastIdx[b] - 1

      const b2bA = lastIdx[a] === t - 1 ? 1 : 0
      const b2bB = lastIdx[b] === t - 1 ? 1 : 0

      const priority =
        -(b2bA + b2bB) * 1000 +
        Math.max(waitA, waitB) * 22 +
        (waitA + waitB) * 12 +
        (remainingDegree[a] + remainingDegree[b]) * 2.2 +
        Math.random() * 4.5

      if (priority > bestPriority) {
        bestPriority = priority
        bestIdx = i
      }
    }

    const picked = remaining.splice(bestIdx, 1)[0]
    order.push(picked)
    lastIdx[picked[0]] = t
    lastIdx[picked[1]] = t
    remainingDegree[picked[0]]--
    remainingDegree[picked[1]]--
  }

  return order
}

function optimizeOrder(initial: Edge[], teamCount: number, iterations: number): { order: Edge[]; eval: Evaluation } {
  let current = initial.map((e) => [e[0], e[1]] as Edge)
  let currentEval = evaluateOrder(current, teamCount)
  let best = current.map((e) => [e[0], e[1]] as Edge)
  let bestEval = currentEval

  const m = current.length
  if (m <= 2) return { order: best, eval: bestEval }

  for (let step = 0; step < iterations; step++) {
    const i = Math.floor(Math.random() * m)
    let j = Math.floor(Math.random() * (m - 1))
    if (j >= i) j++

    const tmp = current[i]
    current[i] = current[j]
    current[j] = tmp

    const nextEval = evaluateOrder(current, teamCount)
    const temp = 12 * (1 - step / iterations) + 0.05
    const delta = nextEval.score - currentEval.score

    if (delta <= 0 || Math.random() < Math.exp(-delta / (temp * 12))) {
      currentEval = nextEval
      if (nextEval.score < bestEval.score) {
        best = current.map((e) => [e[0], e[1]] as Edge)
        bestEval = nextEval
      }
    } else {
      current[j] = current[i]
      current[i] = tmp
    }
  }

  return { order: best, eval: bestEval }
}

/**
 * Assigns each match to one of `sessionCount` (= matchesPerTeam) balanced sessions:
 * - For even teamCount: EXACT teamCount / 2 matches per session (every team plays once per session!).
 * - For odd teamCount: spreads totalMatches as evenly as possible across `sessionCount` sessions.
 */
function getSessionNumberForMatch(
  matchIdx: number,
  totalMatches: number,
  sessionCount: number
): number {
  const base = Math.floor(totalMatches / sessionCount)
  const remainder = totalMatches % sessionCount
  const cutoff = remainder * (base + 1)
  if (matchIdx < cutoff) {
    return Math.floor(matchIdx / (base + 1)) + 1
  }
  return remainder + Math.floor((matchIdx - cutoff) / Math.max(1, base)) + 1
}

function addMinutesToTime(startTime: string, minutesToAdd: number): string {
  const match = /^(\d{1,2}):(\d{2})$/.exec(startTime.trim())
  if (!match) return ''
  const baseMinutes = Number(match[1]) * 60 + Number(match[2])
  const total = ((baseMinutes + minutesToAdd) % (24 * 60) + 24 * 60) % (24 * 60)
  const hh = String(Math.floor(total / 60)).padStart(2, '0')
  const mm = String(total % 60).padStart(2, '0')
  return `${hh}:${mm}`
}

export function validateScheduleConfig(teamCount: number, matchesPerTeam: number): string | null {
  if (!Number.isInteger(teamCount) || teamCount < 2 || teamCount > 26) {
    return 'Jumlah tim harus antara 2 sampai 26 tim.'
  }
  if (!Number.isInteger(matchesPerTeam) || matchesPerTeam < 1 || matchesPerTeam > 30) {
    return 'Jatah main per tim harus antara 1 sampai 30 pertandingan.'
  }
  if ((teamCount * matchesPerTeam) % 2 !== 0) {
    return `Kombinasi ${teamCount} tim × ${matchesPerTeam} laga = ${teamCount * matchesPerTeam} (ganjil). Agar setiap tim bermain tepat sama banyak, hasil kali jumlah tim × jatah main harus genap. Contoh: ubah jatah main menjadi ${matchesPerTeam + 1} atau ${Math.max(2, matchesPerTeam - 1)}.`
  }
  return null
}

export function computeScheduleSummary(
  order: Edge[],
  config: ScheduleConfig
): ScheduleSummary {
  const { teamCount, matchesPerTeam, startTime, matchDurationMinutes, breakMinutes, useTimeLabels } = config
  const totalMatches = order.length
  const totalSessions = Math.max(1, matchesPerTeam)

  const matches: MatchItem[] = order.map(([homeIdx, awayIdx], idx) => {
    const startOffset = idx * (Math.max(1, matchDurationMinutes) + Math.max(0, breakMinutes))
    const endOffset = startOffset + Math.max(1, matchDurationMinutes)
    return {
      matchNumber: idx + 1,
      sessionNumber: getSessionNumberForMatch(idx, totalMatches, totalSessions),
      homeTeamIndex: homeIdx,
      awayTeamIndex: awayIdx,
      homeLetter: getTeamLetter(homeIdx),
      awayLetter: getTeamLetter(awayIdx),
      startTime: useTimeLabels ? addMinutesToTime(startTime, startOffset) : undefined,
      endTime: useTimeLabels ? addMinutesToTime(startTime, endOffset) : undefined,
    }
  })

  // Check if every session contains every team exactly once
  const sessionsAreExactPerTeam =
    teamCount % 2 === 0 &&
    Array.from({ length: totalSessions }, (_, sIdx) => {
      const sNum = sIdx + 1
      const sMatches = matches.filter((m) => m.sessionNumber === sNum)
      if (sMatches.length !== teamCount / 2) return false
      const seen = new Set<number>()
      for (const m of sMatches) {
        if (seen.has(m.homeTeamIndex) || seen.has(m.awayTeamIndex)) return false
        seen.add(m.homeTeamIndex)
        seen.add(m.awayTeamIndex)
      }
      return seen.size === teamCount
    }).every(Boolean)

  const stats: TeamScheduleStats[] = Array.from({ length: teamCount }, (_, teamIdx) => {
    const matchNumbers: number[] = []
    const opponentCounts: Record<string, number> = {}

    for (const m of matches) {
      if (m.homeTeamIndex === teamIdx) {
        matchNumbers.push(m.matchNumber)
        opponentCounts[m.awayLetter] = (opponentCounts[m.awayLetter] ?? 0) + 1
      } else if (m.awayTeamIndex === teamIdx) {
        matchNumbers.push(m.matchNumber)
        opponentCounts[m.homeLetter] = (opponentCounts[m.homeLetter] ?? 0) + 1
      }
    }

    const gaps: number[] = []
    let maxGap = 0
    let backToBackCount = 0
    for (let i = 1; i < matchNumbers.length; i++) {
      const gap = matchNumbers[i] - matchNumbers[i - 1] - 1
      gaps.push(gap)
      if (gap > maxGap) maxGap = gap
      if (gap === 0) backToBackCount++
    }

    const avgGap = gaps.length > 0 ? gaps.reduce((s, g) => s + g, 0) / gaps.length : 0
    const initialWait = matchNumbers.length > 0 ? matchNumbers[0] - 1 : 0
    const finalWait = matchNumbers.length > 0 ? totalMatches - matchNumbers[matchNumbers.length - 1] : 0

    return {
      teamIndex: teamIdx,
      letter: getTeamLetter(teamIdx),
      played: matchNumbers.length,
      matchNumbers,
      gaps,
      maxGap,
      avgGap,
      backToBackCount,
      initialWait,
      finalWait,
      opponentCounts,
    }
  })

  const evaluation = evaluateOrder(order, teamCount)
  const pairSet = new Set<string>()
  for (const [a, b] of order) {
    const lo = Math.min(a, b)
    const hi = Math.max(a, b)
    pairSet.add(`${lo}-${hi}`)
  }

  return {
    matches,
    stats,
    totalSessions,
    sessionsAreExactPerTeam,
    overallMaxGap: evaluation.maxGap,
    overallMaxInitialWait: evaluation.maxInitialWait,
    overallMaxFinalWait: evaluation.maxFinalWait,
    totalBackToBack: evaluation.totalBackToBack,
    uniqueMatchups: pairSet.size,
    totalMatches,
    repeatMatchups: totalMatches - pairSet.size,
    score: evaluation.score,
  }
}

export function generateFairSchedule(config: ScheduleConfig): ScheduleSummary {
  const error = validateScheduleConfig(config.teamCount, config.matchesPerTeam)
  if (error) {
    throw new Error(error)
  }

  const { teamCount, matchesPerTeam } = config
  const restarts = 6

  let overallBestOrder: Edge[] = []
  let overallBestScore = Infinity

  if (teamCount % 2 === 0) {
    // EXACT session structure: K sessions, each team plays EXACTLY 1x per session!
    for (let r = 0; r < restarts; r++) {
      const sessions = buildEvenSessions(teamCount, matchesPerTeam)
      const optimized = optimizeSessionsOrder(sessions, teamCount, 2200)
      if (optimized.eval.score < overallBestScore) {
        overallBestScore = optimized.eval.score
        overallBestOrder = optimized.sessions.flat()
      }
    }
  } else {
    // Odd N (K even): Walecki Hamiltonian cycles + global wait-time optimization,
    // partitioned cleanly into K balanced sessions.
    for (let r = 0; r < restarts; r++) {
      const edges = buildOddEdges(teamCount, matchesPerTeam)
      let bestGreedy = edges
      let bestGreedyScore = evaluateOrder(bestGreedy, teamCount).score

      for (let g = 0; g < 16; g++) {
        const candidate = buildGreedyOrder(edges, teamCount)
        const score = evaluateOrder(candidate, teamCount).score
        if (score < bestGreedyScore) {
          bestGreedy = candidate
          bestGreedyScore = score
        }
      }

      const optimized = optimizeOrder(bestGreedy, teamCount, 1800)
      if (optimized.eval.score < overallBestScore) {
        overallBestScore = optimized.eval.score
        overallBestOrder = optimized.order
      }
    }
  }

  return computeScheduleSummary(overallBestOrder, config)
}

export function groupMatchesBySession(matches: MatchItem[]): Array<{ sessionNumber: number; matches: MatchItem[] }> {
  const map = new Map<number, MatchItem[]>()
  for (const m of matches) {
    const sNum = m.sessionNumber ?? 1
    const arr = map.get(sNum) ?? []
    arr.push(m)
    map.set(sNum, arr)
  }
  return Array.from(map.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([sessionNumber, list]) => ({ sessionNumber, matches: list }))
}

export function formatScheduleAsWhatsApp(
  summary: ScheduleSummary,
  title: string,
  subtitle: string,
  teamNames?: Record<number, string>
): string {
  const lines: string[] = []
  lines.push(`*JADWAL ${title.toUpperCase()}*`)
  if (subtitle.trim()) lines.push(subtitle.trim())

  const groups = groupMatchesBySession(summary.matches)
  for (const group of groups) {
    lines.push('')
    lines.push(`*— SESI ${group.sessionNumber} —*`)
    for (const m of group.matches) {
      const timePart = m.startTime && m.endTime ? ` (${m.startTime}–${m.endTime})` : ''
      const homeName = getTeamDisplayName(m.homeTeamIndex, teamNames)
      const awayName = getTeamDisplayName(m.awayTeamIndex, teamNames)
      lines.push(`Match ${m.matchNumber}${timePart}: *${homeName}* vs *${awayName}*`)
    }
  }

  lines.push('')
  lines.push(`_Total ${summary.totalMatches} pertandingan (${summary.totalSessions} sesi) • Jeda terlama ${summary.overallMaxGap} match_`)
  return lines.join('\n')
}
