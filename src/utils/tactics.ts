import type { PitchMode, PlayerItem, TacticalToken, TeamSetupConfig } from '../types'
import { getOutfieldSlotKey } from './constants'

export interface FormationSlotDef {
  role: string
  x: number
  y: number
  isGk?: boolean
}

export interface FormationPreset {
  id: string
  name: string
  mode: PitchMode
  outfieldCount: number
  description: string
  slots: FormationSlotDef[]
}

export const FORMATION_PRESETS: FormationPreset[] = [
  // ================= MINI SOCCER: 6 outfield (+1 GK = 7v7) =================
  {
    id: 'ms-6-231',
    name: '2-3-1',
    mode: 'minisoccer',
    outfieldCount: 6,
    description: 'Seimbang & paling populer untuk minisoccer 7v7',
    slots: [
      { role: 'GK', x: 50, y: 89, isGk: true },
      { role: 'CB', x: 34, y: 71 },
      { role: 'CB', x: 66, y: 71 },
      { role: 'LM', x: 19, y: 47 },
      { role: 'CM', x: 50, y: 49 },
      { role: 'RM', x: 81, y: 47 },
      { role: 'ST', x: 50, y: 21 },
    ],
  },
  {
    id: 'ms-6-33',
    name: '3-3',
    mode: 'minisoccer',
    outfieldCount: 6,
    description: 'Rapat di belakang, cepat menyerang 3 sejajar',
    slots: [
      { role: 'GK', x: 50, y: 89, isGk: true },
      { role: 'LB', x: 22, y: 69 },
      { role: 'CB', x: 50, y: 72 },
      { role: 'RB', x: 78, y: 69 },
      { role: 'LW', x: 22, y: 29 },
      { role: 'ST', x: 50, y: 22 },
      { role: 'RW', x: 78, y: 29 },
    ],
  },
  {
    id: 'ms-6-213',
    name: '2-1-3',
    mode: 'minisoccer',
    outfieldCount: 6,
    description: 'Menyerang agresif dengan 1 pivot penyeimbang',
    slots: [
      { role: 'GK', x: 50, y: 89, isGk: true },
      { role: 'CB', x: 32, y: 73 },
      { role: 'CB', x: 68, y: 73 },
      { role: 'CDM', x: 50, y: 52 },
      { role: 'LW', x: 21, y: 28 },
      { role: 'ST', x: 50, y: 20 },
      { role: 'RW', x: 79, y: 28 },
    ],
  },
  {
    id: 'ms-6-321',
    name: '3-2-1',
    mode: 'minisoccer',
    outfieldCount: 6,
    description: 'Solid bertahan & nyaman membangun serangan',
    slots: [
      { role: 'GK', x: 50, y: 89, isGk: true },
      { role: 'LB', x: 22, y: 70 },
      { role: 'CB', x: 50, y: 73 },
      { role: 'RB', x: 78, y: 70 },
      { role: 'CM', x: 34, y: 47 },
      { role: 'CM', x: 66, y: 47 },
      { role: 'ST', x: 50, y: 22 },
    ],
  },
  {
    id: 'ms-6-222',
    name: '2-2-2',
    mode: 'minisoccer',
    outfieldCount: 6,
    description: 'Kompak berpasangan, duet striker di depan',
    slots: [
      { role: 'GK', x: 50, y: 89, isGk: true },
      { role: 'CB', x: 34, y: 72 },
      { role: 'CB', x: 66, y: 72 },
      { role: 'CM', x: 32, y: 48 },
      { role: 'CM', x: 68, y: 48 },
      { role: 'ST', x: 36, y: 23 },
      { role: 'ST', x: 64, y: 23 },
    ],
  },
  {
    id: 'ms-6-132',
    name: '1-3-2',
    mode: 'minisoccer',
    outfieldCount: 6,
    description: 'Pressing tinggi dengan 1 libero di belakang',
    slots: [
      { role: 'GK', x: 50, y: 89, isGk: true },
      { role: 'CB', x: 50, y: 73 },
      { role: 'LM', x: 20, y: 49 },
      { role: 'CM', x: 50, y: 50 },
      { role: 'RM', x: 80, y: 49 },
      { role: 'ST', x: 36, y: 22 },
      { role: 'ST', x: 64, y: 22 },
    ],
  },

  // ================= MINI SOCCER: 7 outfield (+1 GK = 8v8) =================
  {
    id: 'ms-7-331',
    name: '3-3-1',
    mode: 'minisoccer',
    outfieldCount: 7,
    description: 'Formasi seimbang paling ideal untuk 8v8',
    slots: [
      { role: 'GK', x: 50, y: 89, isGk: true },
      { role: 'LB', x: 21, y: 70 },
      { role: 'CB', x: 50, y: 73 },
      { role: 'RB', x: 79, y: 70 },
      { role: 'LM', x: 19, y: 46 },
      { role: 'CM', x: 50, y: 49 },
      { role: 'RM', x: 81, y: 46 },
      { role: 'ST', x: 50, y: 21 },
    ],
  },
  {
    id: 'ms-7-232',
    name: '2-3-2',
    mode: 'minisoccer',
    outfieldCount: 7,
    description: 'Menyerang dengan dua striker tajam',
    slots: [
      { role: 'GK', x: 50, y: 89, isGk: true },
      { role: 'CB', x: 34, y: 72 },
      { role: 'CB', x: 66, y: 72 },
      { role: 'LM', x: 19, y: 48 },
      { role: 'CM', x: 50, y: 50 },
      { role: 'RM', x: 81, y: 48 },
      { role: 'ST', x: 36, y: 22 },
      { role: 'ST', x: 64, y: 22 },
    ],
  },
  {
    id: 'ms-7-322',
    name: '3-2-2',
    mode: 'minisoccer',
    outfieldCount: 7,
    description: 'Pertahanan rapat + kombinasi dua penyerang',
    slots: [
      { role: 'GK', x: 50, y: 89, isGk: true },
      { role: 'LB', x: 21, y: 70 },
      { role: 'CB', x: 50, y: 73 },
      { role: 'RB', x: 79, y: 70 },
      { role: 'CM', x: 35, y: 48 },
      { role: 'CM', x: 65, y: 48 },
      { role: 'ST', x: 36, y: 22 },
      { role: 'ST', x: 64, y: 22 },
    ],
  },
  {
    id: 'ms-7-241',
    name: '2-4-1',
    mode: 'minisoccer',
    outfieldCount: 7,
    description: 'Dominasi penguasaan bola di lini tengah',
    slots: [
      { role: 'GK', x: 50, y: 89, isGk: true },
      { role: 'CB', x: 34, y: 73 },
      { role: 'CB', x: 66, y: 73 },
      { role: 'LM', x: 16, y: 47 },
      { role: 'CM', x: 39, y: 50 },
      { role: 'CM', x: 61, y: 50 },
      { role: 'RM', x: 84, y: 47 },
      { role: 'ST', x: 50, y: 21 },
    ],
  },

  // ================= MINI SOCCER: 5 outfield (+1 GK = 6v6) =================
  {
    id: 'ms-5-221',
    name: '2-2-1',
    mode: 'minisoccer',
    outfieldCount: 5,
    description: 'Seimbang & mudah rotasi untuk 6v6',
    slots: [
      { role: 'GK', x: 50, y: 89, isGk: true },
      { role: 'CB', x: 33, y: 71 },
      { role: 'CB', x: 67, y: 71 },
      { role: 'CM', x: 30, y: 47 },
      { role: 'CM', x: 70, y: 47 },
      { role: 'ST', x: 50, y: 22 },
    ],
  },
  {
    id: 'ms-5-212',
    name: '2-1-2',
    mode: 'minisoccer',
    outfieldCount: 5,
    description: 'Transisi cepat dengan dua striker',
    slots: [
      { role: 'GK', x: 50, y: 89, isGk: true },
      { role: 'CB', x: 32, y: 72 },
      { role: 'CB', x: 68, y: 72 },
      { role: 'CM', x: 50, y: 49 },
      { role: 'ST', x: 35, y: 24 },
      { role: 'ST', x: 65, y: 24 },
    ],
  },
  {
    id: 'ms-5-122',
    name: '1-2-2',
    mode: 'minisoccer',
    outfieldCount: 5,
    description: 'Menyerang aktif dengan sayap lebar',
    slots: [
      { role: 'GK', x: 50, y: 89, isGk: true },
      { role: 'CB', x: 50, y: 73 },
      { role: 'LM', x: 24, y: 49 },
      { role: 'RM', x: 76, y: 49 },
      { role: 'ST', x: 35, y: 23 },
      { role: 'ST', x: 65, y: 23 },
    ],
  },

  // ================= MINI SOCCER: 4 outfield (+1 GK = 5v5 / Futsal) =================
  {
    id: 'ms-4-121',
    name: '1-2-1',
    mode: 'minisoccer',
    outfieldCount: 4,
    description: 'Diamond klasik 5v5 / futsal',
    slots: [
      { role: 'GK', x: 50, y: 89, isGk: true },
      { role: 'CB', x: 50, y: 70 },
      { role: 'LM', x: 22, y: 47 },
      { role: 'RM', x: 78, y: 47 },
      { role: 'ST', x: 50, y: 23 },
    ],
  },
  {
    id: 'ms-4-22',
    name: '2-2',
    mode: 'minisoccer',
    outfieldCount: 4,
    description: 'Formasi kotak bertahan-menyerang seimbang',
    slots: [
      { role: 'GK', x: 50, y: 89, isGk: true },
      { role: 'CB', x: 32, y: 68 },
      { role: 'CB', x: 68, y: 68 },
      { role: 'ST', x: 32, y: 31 },
      { role: 'ST', x: 68, y: 31 },
    ],
  },

  // ================= SEPAK BOLA: 10 outfield (+1 GK = 11v11) =================
  {
    id: 'fb-10-4231',
    name: '4-2-3-1',
    mode: 'football',
    outfieldCount: 10,
    description: 'Fleksibel modern dengan double pivot & gelandang serang',
    slots: [
      { role: 'GK', x: 50, y: 92, isGk: true },
      { role: 'LB', x: 16, y: 72 },
      { role: 'LCB', x: 38, y: 76 },
      { role: 'RCB', x: 62, y: 76 },
      { role: 'RB', x: 84, y: 72 },
      { role: 'LDM', x: 36, y: 56 },
      { role: 'RDM', x: 64, y: 56 },
      { role: 'LW', x: 18, y: 35 },
      { role: 'CAM', x: 50, y: 37 },
      { role: 'RW', x: 82, y: 35 },
      { role: 'ST', x: 50, y: 17 },
    ],
  },
  {
    id: 'fb-10-442',
    name: '4-4-2',
    mode: 'football',
    outfieldCount: 10,
    description: 'Klasik solid dua lini empat & duet striker',
    slots: [
      { role: 'GK', x: 50, y: 92, isGk: true },
      { role: 'LB', x: 16, y: 73 },
      { role: 'LCB', x: 38, y: 76 },
      { role: 'RCB', x: 62, y: 76 },
      { role: 'RB', x: 84, y: 73 },
      { role: 'LM', x: 16, y: 47 },
      { role: 'LCM', x: 39, y: 50 },
      { role: 'RCM', x: 61, y: 50 },
      { role: 'RM', x: 84, y: 47 },
      { role: 'LS', x: 37, y: 20 },
      { role: 'RS', x: 63, y: 20 },
    ],
  },
  {
    id: 'fb-10-433',
    name: '4-3-3',
    mode: 'football',
    outfieldCount: 10,
    description: 'Menyerang lebar dengan trio lini depan',
    slots: [
      { role: 'GK', x: 50, y: 92, isGk: true },
      { role: 'LB', x: 16, y: 73 },
      { role: 'LCB', x: 38, y: 76 },
      { role: 'RCB', x: 62, y: 76 },
      { role: 'RB', x: 84, y: 73 },
      { role: 'LCM', x: 30, y: 48 },
      { role: 'CDM', x: 50, y: 56 },
      { role: 'RCM', x: 70, y: 48 },
      { role: 'LW', x: 19, y: 25 },
      { role: 'ST', x: 50, y: 17 },
      { role: 'RW', x: 81, y: 25 },
    ],
  },
  {
    id: 'fb-10-352',
    name: '3-5-2',
    mode: 'football',
    outfieldCount: 10,
    description: 'Wingback agresif & dominasi 5 pemain tengah',
    slots: [
      { role: 'GK', x: 50, y: 92, isGk: true },
      { role: 'LCB', x: 28, y: 76 },
      { role: 'CB', x: 50, y: 78 },
      { role: 'RCB', x: 72, y: 76 },
      { role: 'LWB', x: 14, y: 48 },
      { role: 'LCM', x: 35, y: 47 },
      { role: 'CDM', x: 50, y: 56 },
      { role: 'RCM', x: 65, y: 47 },
      { role: 'RWB', x: 86, y: 48 },
      { role: 'LS', x: 37, y: 21 },
      { role: 'RS', x: 63, y: 21 },
    ],
  },
  {
    id: 'fb-10-343',
    name: '3-4-3',
    mode: 'football',
    outfieldCount: 10,
    description: 'High pressing dengan serangan balik mematikan',
    slots: [
      { role: 'GK', x: 50, y: 92, isGk: true },
      { role: 'LCB', x: 28, y: 76 },
      { role: 'CB', x: 50, y: 78 },
      { role: 'RCB', x: 72, y: 76 },
      { role: 'LM', x: 15, y: 48 },
      { role: 'LCM', x: 38, y: 51 },
      { role: 'RCM', x: 62, y: 51 },
      { role: 'RM', x: 85, y: 48 },
      { role: 'LW', x: 20, y: 24 },
      { role: 'ST', x: 50, y: 17 },
      { role: 'RW', x: 80, y: 24 },
    ],
  },
  {
    id: 'fb-10-4141',
    name: '4-1-4-1',
    mode: 'football',
    outfieldCount: 10,
    description: 'Disiplin bertahan dengan transisi cepat',
    slots: [
      { role: 'GK', x: 50, y: 92, isGk: true },
      { role: 'LB', x: 16, y: 73 },
      { role: 'LCB', x: 38, y: 76 },
      { role: 'RCB', x: 62, y: 76 },
      { role: 'RB', x: 84, y: 73 },
      { role: 'CDM', x: 50, y: 61 },
      { role: 'LM', x: 16, y: 42 },
      { role: 'LCM', x: 38, y: 44 },
      { role: 'RCM', x: 62, y: 44 },
      { role: 'RM', x: 84, y: 42 },
      { role: 'ST', x: 50, y: 18 },
    ],
  },
  {
    id: 'fb-10-532',
    name: '5-3-2',
    mode: 'football',
    outfieldCount: 10,
    description: 'Pertahanan ekstra rapat dengan serangan balik',
    slots: [
      { role: 'GK', x: 50, y: 92, isGk: true },
      { role: 'LWB', x: 13, y: 66 },
      { role: 'LCB', x: 31, y: 76 },
      { role: 'CB', x: 50, y: 78 },
      { role: 'RCB', x: 69, y: 76 },
      { role: 'RWB', x: 87, y: 66 },
      { role: 'LCM', x: 31, y: 49 },
      { role: 'CM', x: 50, y: 52 },
      { role: 'RCM', x: 69, y: 49 },
      { role: 'LS', x: 37, y: 21 },
      { role: 'RS', x: 63, y: 21 },
    ],
  },

  // ================= SEPAK BOLA: 9 outfield (+1 GK = 10v10) =================
  {
    id: 'fb-9-432',
    name: '4-3-2',
    mode: 'football',
    outfieldCount: 9,
    description: 'Seimbang untuk lapangan besar 10v10',
    slots: [
      { role: 'GK', x: 50, y: 92, isGk: true },
      { role: 'LB', x: 16, y: 73 },
      { role: 'LCB', x: 38, y: 76 },
      { role: 'RCB', x: 62, y: 76 },
      { role: 'RB', x: 84, y: 73 },
      { role: 'LCM', x: 28, y: 48 },
      { role: 'CM', x: 50, y: 52 },
      { role: 'RCM', x: 72, y: 48 },
      { role: 'LS', x: 36, y: 22 },
      { role: 'RS', x: 64, y: 22 },
    ],
  },
  {
    id: 'fb-9-342',
    name: '3-4-2',
    mode: 'football',
    outfieldCount: 9,
    description: 'Menyerang lewat lebar lapangan 10v10',
    slots: [
      { role: 'GK', x: 50, y: 92, isGk: true },
      { role: 'LCB', x: 28, y: 76 },
      { role: 'CB', x: 50, y: 78 },
      { role: 'RCB', x: 72, y: 76 },
      { role: 'LM', x: 16, y: 48 },
      { role: 'LCM', x: 39, y: 50 },
      { role: 'RCM', x: 61, y: 50 },
      { role: 'RM', x: 84, y: 48 },
      { role: 'LS', x: 37, y: 22 },
      { role: 'RS', x: 63, y: 22 },
    ],
  },
  {
    id: 'fb-9-441',
    name: '4-4-1',
    mode: 'football',
    outfieldCount: 9,
    description: 'Kompak & rapat untuk 10v10',
    slots: [
      { role: 'GK', x: 50, y: 92, isGk: true },
      { role: 'LB', x: 16, y: 73 },
      { role: 'LCB', x: 38, y: 76 },
      { role: 'RCB', x: 62, y: 76 },
      { role: 'RB', x: 84, y: 73 },
      { role: 'LM', x: 16, y: 47 },
      { role: 'LCM', x: 39, y: 50 },
      { role: 'RCM', x: 61, y: 50 },
      { role: 'RM', x: 84, y: 47 },
      { role: 'ST', x: 50, y: 21 },
    ],
  },
]

export function detectPitchMode(outfieldPerTeam: number): PitchMode {
  return outfieldPerTeam >= 9 ? 'football' : 'minisoccer'
}

export function getPresetsForMode(mode: PitchMode, outfieldCount?: number): FormationPreset[] {
  const modePresets = FORMATION_PRESETS.filter((p) => p.mode === mode)
  if (!outfieldCount) return modePresets
  const exact = modePresets.filter((p) => p.outfieldCount === outfieldCount)
  return exact.length > 0 ? exact : modePresets
}

export function getDefaultPreset(mode: PitchMode, outfieldCount: number): FormationPreset {
  const exact = FORMATION_PRESETS.find((p) => p.mode === mode && p.outfieldCount === outfieldCount)
  if (exact) return exact
  const byMode = FORMATION_PRESETS.filter((p) => p.mode === mode)
  // Pick closest outfield count in same mode
  byMode.sort((a, b) => Math.abs(a.outfieldCount - outfieldCount) - Math.abs(b.outfieldCount - outfieldCount))
  return byMode[0] ?? FORMATION_PRESETS[0]
}

export function getTeamOutfieldPlayers(params: {
  teamIndex: number
  setup: TeamSetupConfig
  outfieldPlayers: PlayerItem[]
  assignments: Record<string, string | null>
}): Array<{ player: PlayerItem; posName: string }> {
  const { teamIndex, setup, outfieldPlayers, assignments } = params
  const playerMap = new Map<string, PlayerItem>()
  for (const p of outfieldPlayers) playerMap.set(p.id, p)

  const list: Array<{ player: PlayerItem; posName: string }> = []
  const positions = setup.positions.filter((p) => p.count > 0)
  for (const pos of positions) {
    for (let s = 0; s < pos.count; s++) {
      const pid = assignments[getOutfieldSlotKey(teamIndex, pos.id, s)]
      if (pid && playerMap.has(pid)) {
        list.push({ player: playerMap.get(pid)!, posName: pos.name })
      }
    }
  }
  return list
}

function shortenName(name: string): string {
  const parts = name.trim().split(/\s+/)
  if (parts.length <= 1) return name.slice(0, 12)
  return parts[0].length >= 3 ? parts[0].slice(0, 12) : `${parts[0]} ${parts[1]}`.slice(0, 14)
}

function classifyStep2Group(posName: string): 'def' | 'mid' | 'wing' | 'fwd' {
  const n = posName.toLowerCase()
  if (/(cb|bek|df|back|libero|stopper|lb|rb)/.test(n)) return 'def'
  if (/(wing|sayap|lw|rw|lm|rm)/.test(n)) return 'wing'
  if (/(fwd|forward|st|striker|cf|depan|penyerang|ls|rs)/.test(n)) return 'fwd'
  return 'mid'
}

function classifySlotGroup(role: string): 'def' | 'mid' | 'wing' | 'fwd' {
  const r = role.toUpperCase()
  if (['CB', 'LCB', 'RCB', 'LB', 'RB', 'LWB', 'RWB'].includes(r)) return 'def'
  if (['LW', 'RW', 'LM', 'RM'].includes(r)) return 'wing'
  if (['ST', 'LS', 'RS', 'CF'].includes(r)) return 'fwd'
  return 'mid'
}

/**
 * Matches Step 2 team players to formation outfield slots intelligently by position group
 * (CB/Bek -> defenders, Winger -> wide slots, Forward/ST -> strikers, Mid -> midfield),
 * then fills any remaining slots with leftover players.
 */
function matchPlayersToSlots(
  outfieldSlots: Array<{ idx: number; slot: FormationSlotDef }>,
  teamPlayers: Array<{ player: PlayerItem; posName: string }>
): Map<number, PlayerItem> {
  const result = new Map<number, PlayerItem>()
  const usedPlayerIds = new Set<string>()
  const usedSlotIdxs = new Set<number>()

  // Pass 1: exact group match
  for (const item of outfieldSlots) {
    const targetGroup = classifySlotGroup(item.slot.role)
    const candidate = teamPlayers.find(
      (tp) => !usedPlayerIds.has(tp.player.id) && classifyStep2Group(tp.posName) === targetGroup
    )
    if (candidate) {
      result.set(item.idx, candidate.player)
      usedPlayerIds.add(candidate.player.id)
      usedSlotIdxs.add(item.idx)
    }
  }

  // Pass 2: fill any remaining open slots with remaining players in order
  for (const item of outfieldSlots) {
    if (usedSlotIdxs.has(item.idx)) continue
    const candidate = teamPlayers.find((tp) => !usedPlayerIds.has(tp.player.id))
    if (candidate) {
      result.set(item.idx, candidate.player)
      usedPlayerIds.add(candidate.player.id)
      usedSlotIdxs.add(item.idx)
    }
  }

  return result
}

const KNOWN_ROLES = new Set([
  'GK', 'CB', 'LCB', 'RCB', 'LB', 'RB', 'LWB', 'RWB',
  'CDM', 'LDM', 'RDM', 'CM', 'LCM', 'RCM', 'CAM',
  'LM', 'RM', 'LW', 'RW', 'ST', 'LS', 'RS', 'CF',
])

export function isPlaceholderLabel(tok: TacticalToken): boolean {
  const clean = tok.label.trim().toUpperCase()
  return clean === '' || clean === tok.role.toUpperCase() || KNOWN_ROLES.has(clean)
}

/**
 * Builds tactical tokens for a formation preset:
 * - When `forceSyncFromStep2` is true, always pulls names from Step 2 (position-aware!)
 *   while preserving custom dragged coordinates if requested.
 * - Otherwise preserves previously customized player names when switching formations,
 *   and fills empty/placeholder tokens automatically from Step 2.
 */
export function buildTokensFromPreset(params: {
  preset: FormationPreset
  existingTokens?: TacticalToken[]
  teamPlayers?: Array<{ player: PlayerItem; posName: string }>
  defaultGk?: PlayerItem
  preservePositions?: boolean
  forceSyncFromStep2?: boolean
}): TacticalToken[] {
  const {
    preset,
    existingTokens,
    teamPlayers = [],
    defaultGk,
    preservePositions = false,
    forceSyncFromStep2 = false,
  } = params

  const prevGk = existingTokens?.find((t) => t.isGk)
  const prevOutfield = existingTokens?.filter((t) => !t.isGk) ?? []

  const outfieldSlots: Array<{ idx: number; slot: FormationSlotDef }> = []
  preset.slots.forEach((slot, idx) => {
    if (!slot.isGk) outfieldSlots.push({ idx, slot })
  })
  const matchedPlayers = matchPlayersToSlots(outfieldSlots, teamPlayers)

  let outfieldIdx = 0
  return preset.slots.map((slot, idx) => {
    if (slot.isGk) {
      const keepPrev = !forceSyncFromStep2 && prevGk && !isPlaceholderLabel(prevGk)
      const x = preservePositions && prevGk ? prevGk.x : slot.x
      const y = preservePositions && prevGk ? prevGk.y : slot.y
      if (keepPrev && prevGk) {
        return {
          id: `tok-gk-${idx}`,
          role: slot.role,
          label: prevGk.label,
          playerId: prevGk.playerId ?? null,
          x,
          y,
          isGk: true,
        }
      }
      return {
        id: `tok-gk-${idx}`,
        role: slot.role,
        label: defaultGk ? shortenName(defaultGk.name) : 'GK',
        playerId: defaultGk?.id ?? null,
        x,
        y,
        isGk: true,
      }
    }

    const prev = prevOutfield[outfieldIdx]
    const matchedPlayer = matchedPlayers.get(idx)
    outfieldIdx++

    const x = preservePositions && prev ? prev.x : slot.x
    const y = preservePositions && prev ? prev.y : slot.y

    if (!forceSyncFromStep2 && prev && !isPlaceholderLabel(prev)) {
      return {
        id: `tok-${idx}`,
        role: slot.role,
        label: prev.label,
        playerId: prev.playerId ?? null,
        x,
        y,
      }
    }

    return {
      id: `tok-${idx}`,
      role: slot.role,
      label: matchedPlayer ? shortenName(matchedPlayer.name) : slot.role,
      playerId: matchedPlayer?.id ?? null,
      x,
      y,
    }
  })
}
