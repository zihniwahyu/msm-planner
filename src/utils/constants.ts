import type { PositionConfig, TeamSetupConfig } from '../types'

export interface TeamPalette {
  name: string
  headerBg: string
  headerText: string
  softBg: string
  border: string
  badgeBg: string
  badgeText: string
  accent: string
}

export const TEAM_PALETTES: TeamPalette[] = [
  {
    name: 'Emerald',
    headerBg: '#065F46',
    headerText: '#FFFFFF',
    softBg: '#ECFDF5',
    border: '#A7F3D0',
    badgeBg: '#D1FAE5',
    badgeText: '#065F46',
    accent: '#10B981',
  },
  {
    name: 'Royal Blue',
    headerBg: '#1E40AF',
    headerText: '#FFFFFF',
    softBg: '#EFF6FF',
    border: '#BFDBFE',
    badgeBg: '#DBEAFE',
    badgeText: '#1E40AF',
    accent: '#3B82F6',
  },
  {
    name: 'Amber',
    headerBg: '#B45309',
    headerText: '#FFFFFF',
    softBg: '#FFFBEB',
    border: '#FDE68A',
    badgeBg: '#FEF3C7',
    badgeText: '#92400E',
    accent: '#F59E0B',
  },
  {
    name: 'Rose',
    headerBg: '#9F1239',
    headerText: '#FFFFFF',
    softBg: '#FFF1F2',
    border: '#FECDD3',
    badgeBg: '#FFE4E6',
    badgeText: '#9F1239',
    accent: '#F43F5E',
  },
  {
    name: 'Violet',
    headerBg: '#5B21B6',
    headerText: '#FFFFFF',
    softBg: '#F5F3FF',
    border: '#DDD6FE',
    badgeBg: '#EDE9FE',
    badgeText: '#5B21B6',
    accent: '#8B5CF6',
  },
  {
    name: 'Cyan',
    headerBg: '#155E75',
    headerText: '#FFFFFF',
    softBg: '#ECFEFF',
    border: '#A5F3FC',
    badgeBg: '#CFFAFE',
    badgeText: '#155E75',
    accent: '#06B6D4',
  },
  {
    name: 'Orange',
    headerBg: '#9A3412',
    headerText: '#FFFFFF',
    softBg: '#FFF7ED',
    border: '#FED7AA',
    badgeBg: '#FFEDD5',
    badgeText: '#9A3412',
    accent: '#F97316',
  },
  {
    name: 'Slate',
    headerBg: '#334155',
    headerText: '#FFFFFF',
    softBg: '#F8FAFC',
    border: '#CBD5E1',
    badgeBg: '#E2E8F0',
    badgeText: '#334155',
    accent: '#64748B',
  },
  {
    name: 'Teal',
    headerBg: '#115E59',
    headerText: '#FFFFFF',
    softBg: '#F0FDFA',
    border: '#99F6E4',
    badgeBg: '#CCFBF1',
    badgeText: '#115E59',
    accent: '#14B8A6',
  },
  {
    name: 'Indigo',
    headerBg: '#3730A3',
    headerText: '#FFFFFF',
    softBg: '#EEF2FF',
    border: '#C7D2FE',
    badgeBg: '#E0E7FF',
    badgeText: '#3730A3',
    accent: '#6366F1',
  },
]

export function getTeamLetter(index: number): string {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  if (index < 26) return letters[index]
  return `T${index + 1}`
}

export function getTeamDisplayName(
  index: number,
  teamNames?: Record<number, string>
): string {
  const custom = teamNames?.[index]?.trim()
  return custom || `Tim ${getTeamLetter(index)}`
}

export function getTeamBadgeText(
  index: number,
  teamNames?: Record<number, string>
): string {
  const custom = teamNames?.[index]?.trim()
  if (!custom) return getTeamLetter(index)
  const words = custom.split(/\s+/).filter(Boolean)
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase()
  }
  return custom.slice(0, 2).toUpperCase()
}

export function getTeamPalette(index: number): TeamPalette {
  return TEAM_PALETTES[index % TEAM_PALETTES.length]
}

export function getOutfieldSlotKey(teamIndex: number, posId: string, slotIndex: number): string {
  return `team-${teamIndex}::${posId}::${slotIndex}`
}

export function getGkSlotKey(gkIndex: number): string {
  return `gk::${gkIndex}`
}

export function isGkSlotKey(key: string): boolean {
  return key.startsWith('gk::')
}

export function getTotalFormationSlots(positions: PositionConfig[]): number {
  return positions.reduce((sum, p) => sum + Math.max(0, p.count), 0)
}

export function createDefaultSetup(): TeamSetupConfig {
  return {
    eventTitle: 'Mini Soccer Fun Match',
    eventSubtitle: new Date().toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }),
    teamCount: 6,
    playersPerTeam: 6,
    positions: [
      { id: 'pos-cb', name: 'CB', count: 2 },
      { id: 'pos-mid', name: 'Mid', count: 1 },
      { id: 'pos-winger', name: 'Winger', count: 2 },
      { id: 'pos-fwd', name: 'Forward', count: 1 },
    ],
    gkCount: 3,
    teamNames: {},
  }
}

export const POSITION_PRESETS: Array<{ label: string; description: string; positions: Array<{ name: string; count: number }> }> = [
  {
    label: '6v6 Standar',
    description: '2 CB · 1 Mid · 2 Winger · 1 Forward',
    positions: [
      { name: 'CB', count: 2 },
      { name: 'Mid', count: 1 },
      { name: 'Winger', count: 2 },
      { name: 'Forward', count: 1 },
    ],
  },
  {
    label: '7v7 Seimbang',
    description: '2 CB · 2 Mid · 2 Winger · 1 Forward',
    positions: [
      { name: 'CB', count: 2 },
      { name: 'Mid', count: 2 },
      { name: 'Winger', count: 2 },
      { name: 'Forward', count: 1 },
    ],
  },
  {
    label: '8v8 Penuh',
    description: '3 CB · 2 Mid · 2 Winger · 1 Forward',
    positions: [
      { name: 'CB', count: 3 },
      { name: 'Mid', count: 2 },
      { name: 'Winger', count: 2 },
      { name: 'Forward', count: 1 },
    ],
  },
  {
    label: '11v11 Sepak Bola',
    description: '4 Bek · 2 Pivot · 3 Gelandang/Sayap · 1 ST',
    positions: [
      { name: 'Bek', count: 4 },
      { name: 'Pivot', count: 2 },
      { name: 'AM/Wing', count: 3 },
      { name: 'ST', count: 1 },
    ],
  },
]

export const STORAGE_KEY = 'minisoccer-planner-v1'
