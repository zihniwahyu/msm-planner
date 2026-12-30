import type { PlayerItem } from '../types'

/**
 * Parses pasted player list text:
 * - Splits by newlines (or commas if it's a single comma-separated line)
 * - Strips leading bullets/numbers like "1. Budi", "2) Andi", "- Citra", "* Dedi"
 * - Ignores empty lines and trims whitespace
 */
export function parsePlayerNames(rawText: string): string[] {
  const trimmed = rawText.trim()
  if (!trimmed) return []

  let rawLines = trimmed.split(/\r?\n/)
  // If user pasted comma-separated list on a single line
  if (rawLines.length === 1 && rawLines[0].includes(',')) {
    rawLines = rawLines[0].split(',')
  }

  return rawLines
    .map((line) =>
      line
        // Strip leading list markers like "1.", "12)", "1 -", "-", "*", "•"
        .replace(/^\s*(?:\d+\s*[.):\-–—]\s*|[-*•–—]+\s*)/, '')
        // Also strip trailing notes inside multiple spaces
        .replace(/\s+/g, ' ')
        .trim()
    )
    .filter((name) => name.length > 0)
}

export function createPlayerItems(names: string[], role: 'outfield' | 'gk'): PlayerItem[] {
  const stamp = Date.now().toString(36)
  return names.map((name, idx) => ({
    id: `${role}-${stamp}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    role,
  }))
}
