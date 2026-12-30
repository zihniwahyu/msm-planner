import type { PlayerItem, ScheduleSummary, TeamSetupConfig } from '../types'
import { getGkSlotKey, getOutfieldSlotKey, getTeamBadgeText, getTeamDisplayName, getTeamPalette } from './constants'
import { groupMatchesBySession } from './scheduler'

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}

function drawTopRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.lineTo(x + w, y + h)
  ctx.lineTo(x, y + h)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text
  let truncated = text
  while (truncated.length > 1 && ctx.measureText(`${truncated}…`).width > maxWidth) {
    truncated = truncated.slice(0, -1)
  }
  return `${truncated}…`
}

function triggerDownload(canvas: HTMLCanvasElement, filename: string) {
  const link = document.createElement('a')
  link.download = filename
  link.href = canvas.toDataURL('image/png')
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

function getFontFamily(): string {
  return '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
}

export function exportTeamsToLandscapePng(params: {
  setup: TeamSetupConfig
  outfieldPlayers: PlayerItem[]
  gkPlayers: PlayerItem[]
  assignments: Record<string, string | null>
}) {
  const { setup, outfieldPlayers, gkPlayers, assignments } = params
  const playerMap = new Map<string, PlayerItem>()
  for (const p of outfieldPlayers) playerMap.set(p.id, p)
  for (const p of gkPlayers) playerMap.set(p.id, p)

  const teamCount = Math.max(1, setup.teamCount)
  const positions = setup.positions.filter((p) => p.count > 0)
  const totalSlotsPerTeam = positions.reduce((s, p) => s + p.count, 0)

  // Determine grid layout: keep landscape (<= 6 teams in 1 row; 7-12 in 2 rows; etc.)
  const cols = teamCount <= 6 ? teamCount : teamCount <= 12 ? Math.ceil(teamCount / 2) : 7
  const rows = Math.ceil(teamCount / cols)

  const padX = 56
  const headerH = 148
  const gapX = 20
  const gapY = 26
  const minCardW = cols <= 4 ? 320 : cols <= 6 ? 275 : 230
  const contentW = Math.max(1808, cols * minCardW + (cols - 1) * gapX)
  const canvasW = contentW + padX * 2
  const cardW = (contentW - (cols - 1) * gapX) / cols

  const teamHeaderH = 64
  const posGroupHeaderH = 30
  const slotRowH = 42
  const posGroupGap = 10
  const cardBodyPad = 14

  const singleCardBodyH =
    cardBodyPad * 2 +
    positions.reduce((h, pos, idx) => {
      return h + posGroupHeaderH + pos.count * slotRowH + (idx < positions.length - 1 ? posGroupGap : 0)
    }, 0)
  const cardH = teamHeaderH + Math.max(singleCardBodyH, 120)

  const teamsSectionH = rows * cardH + (rows - 1) * gapY

  // GK section sizing
  const gkCount = Math.max(0, setup.gkCount)
  const gkCols = Math.min(Math.max(gkCount, 1), 6)
  const gkRows = gkCount > 0 ? Math.ceil(gkCount / gkCols) : 0
  const gkSectionGap = gkCount > 0 ? 30 : 0
  const gkSectionH = gkCount > 0 ? 64 + gkRows * 58 + (gkRows - 1) * 12 + 24 : 0

  const footerH = 62
  const topSectionGap = 32
  const rawCanvasH = headerH + topSectionGap + teamsSectionH + gkSectionGap + gkSectionH + footerH
  // Keep pleasant landscape aspect ratio (width >= height * 1.15 whenever practical)
  const canvasH = Math.max(rawCanvasH, Math.round(Math.min(canvasW / 1.78, 1080)))
  const scale = 2 // High-DPI crisp PNG

  const canvas = document.createElement('canvas')
  canvas.width = canvasW * scale
  canvas.height = canvasH * scale
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.scale(scale, scale)

  const font = getFontFamily()

  // Background
  ctx.fillStyle = '#F2F6F3'
  ctx.fillRect(0, 0, canvasW, canvasH)

  // Subtle decorative grid dots
  ctx.fillStyle = 'rgba(15, 122, 76, 0.05)'
  for (let gx = 28; gx < canvasW; gx += 40) {
    for (let gy = headerH + 20; gy < canvasH; gy += 40) {
      ctx.beginPath()
      ctx.arc(gx, gy, 1.5, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // Header Banner
  const grad = ctx.createLinearGradient(0, 0, canvasW, headerH)
  grad.addColorStop(0, '#052E1C')
  grad.addColorStop(0.55, '#0A4F32')
  grad.addColorStop(1, '#0F764A')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, canvasW, headerH)

  // Decorative pitch markings on the right side of header
  ctx.save()
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.arc(canvasW - 140, headerH / 2, 110, 0, Math.PI * 2)
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(canvasW - 140, headerH / 2, 6, 0, Math.PI * 2)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(canvasW - 140, 0)
  ctx.lineTo(canvasW - 140, headerH)
  ctx.stroke()
  ctx.restore()

  // Kicker badge
  drawRoundedRect(ctx, padX, 26, 206, 26, 13)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.15)'
  ctx.fill()
  ctx.fillStyle = '#A7F3D0'
  ctx.font = `700 12px ${font}`
  ctx.textBaseline = 'middle'
  ctx.fillText('PEMBAGIAN TIM & POSISI', padX + 14, 39)

  // Title
  ctx.fillStyle = '#FFFFFF'
  ctx.font = `800 38px ${font}`
  ctx.fillText(
    truncateText(ctx, setup.eventTitle.trim() || 'Mini Soccer Fun Match', contentW - 380),
    padX,
    80
  )

  // Subtitle
  ctx.fillStyle = '#D1FAE5'
  ctx.font = `500 17px ${font}`
  const subtitle = setup.eventSubtitle.trim() || 'Daftar Pembagian Tim Berdasarkan Abjad'
  ctx.fillText(truncateText(ctx, subtitle, contentW - 380), padX, 116)

  // Right stats pill cluster
  const statItems = [
    { label: 'TIM', value: `${teamCount}` },
    { label: 'PEMAIN/TIM', value: `${totalSlotsPerTeam}` },
    { label: 'KIPER (GK)', value: `${gkCount}` },
  ]
  const pillW = 108
  const pillGap = 12
  const startPillX = canvasW - padX - (statItems.length * pillW + (statItems.length - 1) * pillGap)
  statItems.forEach((item, i) => {
    const px = startPillX + i * (pillW + pillGap)
    drawRoundedRect(ctx, px, 40, pillW, 68, 14)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)'
    ctx.fill()
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)'
    ctx.lineWidth = 1.5
    ctx.stroke()

    ctx.fillStyle = '#FFFFFF'
    ctx.font = `800 28px ${font}`
    ctx.textAlign = 'center'
    ctx.fillText(item.value, px + pillW / 2, 66)

    ctx.fillStyle = '#A7F3D0'
    ctx.font = `700 11px ${font}`
    ctx.fillText(item.label, px + pillW / 2, 93)
  })
  ctx.textAlign = 'left'

  // Draw Team Cards
  const cardsStartY = headerH + topSectionGap
  for (let t = 0; t < teamCount; t++) {
    const row = Math.floor(t / cols)
    const col = t % cols
    const cx = padX + col * (cardW + gapX)
    const cy = cardsStartY + row * (cardH + gapY)
    const palette = getTeamPalette(t)
    const badgeTextShort = getTeamBadgeText(t, setup.teamNames)
    const displayName = getTeamDisplayName(t, setup.teamNames)

    // Card drop shadow
    ctx.save()
    ctx.shadowColor = 'rgba(15, 23, 42, 0.08)'
    ctx.shadowBlur = 18
    ctx.shadowOffsetY = 6
    drawRoundedRect(ctx, cx, cy, cardW, cardH, 18)
    ctx.fillStyle = '#FFFFFF'
    ctx.fill()
    ctx.restore()

    // Card border
    drawRoundedRect(ctx, cx, cy, cardW, cardH, 18)
    ctx.strokeStyle = '#DCE5DF'
    ctx.lineWidth = 1.5
    ctx.stroke()

    // Team Header
    drawTopRoundedRect(ctx, cx, cy, cardW, teamHeaderH, 18)
    ctx.fillStyle = palette.headerBg
    ctx.fill()

    // Count filled slots
    let filledCount = 0
    for (const pos of positions) {
      for (let s = 0; s < pos.count; s++) {
        if (assignments[getOutfieldSlotKey(t, pos.id, s)]) filledCount++
      }
    }

    // Team Badge Circle
    ctx.beginPath()
    ctx.arc(cx + 32, cy + teamHeaderH / 2, 18, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)'
    ctx.fill()
    ctx.fillStyle = '#FFFFFF'
    ctx.font = `800 ${badgeTextShort.length > 1 ? 14 : 18}px ${font}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(badgeTextShort, cx + 32, cy + teamHeaderH / 2 + 1)

    // Team Title
    ctx.textAlign = 'left'
    ctx.fillStyle = '#FFFFFF'
    ctx.font = `800 ${displayName.length > 12 ? 15 : displayName.length > 9 ? 17 : 20}px ${font}`
    ctx.fillText(truncateText(ctx, displayName, cardW - 134), cx + 60, cy + teamHeaderH / 2 + 1)

    // Filled Badge
    const badgeText = `${filledCount}/${totalSlotsPerTeam}`
    drawRoundedRect(ctx, cx + cardW - 68, cy + 19, 54, 26, 13)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)'
    ctx.fill()
    ctx.fillStyle = '#FFFFFF'
    ctx.font = `700 13px ${font}`
    ctx.textAlign = 'center'
    ctx.fillText(badgeText, cx + cardW - 41, cy + 32)
    ctx.textAlign = 'left'

    // Positions from top to bottom
    let cursorY = cy + teamHeaderH + cardBodyPad
    positions.forEach((pos, pIdx) => {
      // Position Header Bar
      drawRoundedRect(ctx, cx + cardBodyPad, cursorY, cardW - cardBodyPad * 2, posGroupHeaderH - 4, 7)
      ctx.fillStyle = palette.softBg
      ctx.fill()

      ctx.fillStyle = palette.headerBg
      ctx.font = `800 12px ${font}`
      ctx.fillText(pos.name.toUpperCase(), cx + cardBodyPad + 10, cursorY + (posGroupHeaderH - 4) / 2 + 0.5)

      ctx.textAlign = 'right'
      ctx.fillStyle = '#64748B'
      ctx.font = `600 11px ${font}`
      ctx.fillText(`${pos.count} slot`, cx + cardW - cardBodyPad - 10, cursorY + (posGroupHeaderH - 4) / 2 + 0.5)
      ctx.textAlign = 'left'

      cursorY += posGroupHeaderH

      for (let s = 0; s < pos.count; s++) {
        const key = getOutfieldSlotKey(t, pos.id, s)
        const playerId = assignments[key]
        const player = playerId ? playerMap.get(playerId) : undefined

        // Slot box
        drawRoundedRect(ctx, cx + cardBodyPad, cursorY + 2, cardW - cardBodyPad * 2, slotRowH - 6, 9)
        ctx.fillStyle = player ? '#FFFFFF' : '#F8FAF9'
        ctx.fill()
        ctx.strokeStyle = player ? palette.border : '#E2E8F0'
        ctx.lineWidth = player ? 1.5 : 1
        ctx.stroke()

        // Number pill
        ctx.fillStyle = player ? palette.badgeBg : '#E2E8F0'
        drawRoundedRect(ctx, cx + cardBodyPad + 8, cursorY + 9, 22, 22, 6)
        ctx.fill()
        ctx.fillStyle = player ? palette.badgeText : '#64748B'
        ctx.font = `700 11px ${font}`
        ctx.textAlign = 'center'
        ctx.fillText(String(s + 1), cx + cardBodyPad + 19, cursorY + 20.5)
        ctx.textAlign = 'left'

        // Player Name
        if (player) {
          ctx.fillStyle = '#0F172A'
          ctx.font = `700 14.5px ${font}`
          ctx.fillText(
            truncateText(ctx, player.name, cardW - cardBodyPad * 2 - 48),
            cx + cardBodyPad + 38,
            cursorY + 20.5
          )
        } else {
          ctx.fillStyle = '#94A3B8'
          ctx.font = `500 13px ${font}`
          ctx.fillText('Kosong', cx + cardBodyPad + 38, cursorY + 20.5)
        }

        cursorY += slotRowH
      }

      if (pIdx < positions.length - 1) cursorY += posGroupGap
    })
  }

  // Draw Separate GK Section
  if (gkCount > 0) {
    const gkY = cardsStartY + teamsSectionH + gkSectionGap

    ctx.save()
    ctx.shadowColor = 'rgba(15, 23, 42, 0.07)'
    ctx.shadowBlur = 16
    ctx.shadowOffsetY = 5
    drawRoundedRect(ctx, padX, gkY, contentW, gkSectionH, 18)
    ctx.fillStyle = '#FFFFFF'
    ctx.fill()
    ctx.restore()

    drawRoundedRect(ctx, padX, gkY, contentW, gkSectionH, 18)
    ctx.strokeStyle = '#FCD34D'
    ctx.lineWidth = 2
    ctx.stroke()

    // GK Header Strip
    drawTopRoundedRect(ctx, padX, gkY, contentW, 50, 18)
    ctx.fillStyle = '#92400E'
    ctx.fill()

    ctx.fillStyle = '#FFFFFF'
    ctx.font = `800 18px ${font}`
    ctx.fillText('🧤  TABEL KIPER (GK) — TERPISAH DARI TIM', padX + 20, gkY + 26)

    const filledGks = Array.from({ length: gkCount }, (_, i) => assignments[getGkSlotKey(i)]).filter(Boolean).length
    ctx.textAlign = 'right'
    ctx.fillStyle = '#FEF3C7'
    ctx.font = `700 14px ${font}`
    ctx.fillText(`${filledGks}/${gkCount} Terisi`, padX + contentW - 22, gkY + 26)
    ctx.textAlign = 'left'

    const gkGapX = 14
    const gkCellW = (contentW - 40 - (gkCols - 1) * gkGapX) / gkCols
    for (let g = 0; g < gkCount; g++) {
      const r = Math.floor(g / gkCols)
      const c = g % gkCols
      const gx = padX + 20 + c * (gkCellW + gkGapX)
      const gy = gkY + 64 + r * 70
      const playerId = assignments[getGkSlotKey(g)]
      const player = playerId ? playerMap.get(playerId) : undefined

      drawRoundedRect(ctx, gx, gy, gkCellW, 56, 12)
      ctx.fillStyle = player ? '#FFFBEB' : '#F8FAFC'
      ctx.fill()
      ctx.strokeStyle = player ? '#F59E0B' : '#CBD5E1'
      ctx.lineWidth = player ? 1.8 : 1.2
      ctx.stroke()

      drawRoundedRect(ctx, gx + 10, gy + 13, 52, 30, 8)
      ctx.fillStyle = player ? '#F59E0B' : '#CBD5E1'
      ctx.fill()
      ctx.fillStyle = player ? '#FFFFFF' : '#475569'
      ctx.font = `800 13px ${font}`
      ctx.textAlign = 'center'
      ctx.fillText(`GK ${g + 1}`, gx + 36, gy + 28.5)
      ctx.textAlign = 'left'

      if (player) {
        ctx.fillStyle = '#0F172A'
        ctx.font = `700 16px ${font}`
        ctx.fillText(truncateText(ctx, player.name, gkCellW - 84), gx + 74, gy + 28.5)
      } else {
        ctx.fillStyle = '#94A3B8'
        ctx.font = `500 14px ${font}`
        ctx.fillText('Belum diisi', gx + 74, gy + 28.5)
      }
    }
  }

  // Footer
  ctx.fillStyle = '#64748B'
  ctx.font = `600 13px ${font}`
  ctx.textAlign = 'right'
  ctx.fillText(
    `Dicetak pada ${new Date().toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })}`,
    canvasW - padX,
    canvasH - 28
  )
  ctx.textAlign = 'left'

  const safeTitle = (setup.eventTitle || 'minisoccer')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  triggerDownload(canvas, `pembagian-tim-${safeTitle || 'minisoccer'}.png`)
}

export function exportScheduleToLandscapePng(params: {
  summary: ScheduleSummary
  title: string
  subtitle: string
  teamCount: number
  matchesPerTeam: number
  teamNames?: Record<number, string>
}) {
  const { summary, title, subtitle, teamCount, matchesPerTeam, teamNames } = params
  const sessionGroups = groupMatchesBySession(summary.matches)
  const maxMatchesInSession = Math.max(1, ...sessionGroups.map((g) => g.matches.length))
  const cols = maxMatchesInSession <= 2 ? maxMatchesInSession : maxMatchesInSession <= 4 ? maxMatchesInSession : 4

  const canvasW = 1920
  const padX = 56
  const contentW = canvasW - padX * 2
  const headerH = 148
  const gapX = 16
  const gapY = 12
  const sessionHeaderH = 38
  const sessionGap = 20
  const matchCardW = (contentW - (cols - 1) * gapX) / cols
  const matchCardH = 74

  const sessionsTotalH = sessionGroups.reduce((sum, group, idx) => {
    const r = Math.ceil(group.matches.length / cols)
    return sum + sessionHeaderH + 10 + r * matchCardH + (r - 1) * gapY + (idx < sessionGroups.length - 1 ? sessionGap : 0)
  }, 0)

  const statsRowH = 92
  const canvasH = Math.max(1080, headerH + 30 + sessionsTotalH + 30 + statsRowH + 74)
  const scale = 2

  const canvas = document.createElement('canvas')
  canvas.width = canvasW * scale
  canvas.height = canvasH * scale
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.scale(scale, scale)
  const font = getFontFamily()

  ctx.fillStyle = '#F2F6F3'
  ctx.fillRect(0, 0, canvasW, canvasH)

  // Header
  const grad = ctx.createLinearGradient(0, 0, canvasW, headerH)
  grad.addColorStop(0, '#0F172A')
  grad.addColorStop(0.6, '#1E293B')
  grad.addColorStop(1, '#0F764A')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, canvasW, headerH)

  drawRoundedRect(ctx, padX, 26, 224, 26, 13)
  ctx.fillStyle = 'rgba(255,255,255,0.16)'
  ctx.fill()
  ctx.fillStyle = '#A7F3D0'
  ctx.font = `700 12px ${font}`
  ctx.textBaseline = 'middle'
  ctx.fillText(`JADWAL ${summary.totalSessions} SESI TANDING`, padX + 14, 39)

  ctx.fillStyle = '#FFFFFF'
  ctx.font = `800 38px ${font}`
  ctx.fillText(truncateText(ctx, title || 'Mini Soccer Fun Match', contentW - 420), padX, 80)

  ctx.fillStyle = '#CBD5E1'
  ctx.font = `500 17px ${font}`
  ctx.fillText(
    truncateText(ctx, subtitle || `${teamCount} Tim • ${matchesPerTeam} Match per Tim`, contentW - 420),
    padX,
    116
  )

  const statItems = [
    { label: 'SESI', value: String(summary.totalSessions) },
    { label: 'TOTAL LAGA', value: String(summary.totalMatches) },
    { label: 'JEDA MAX', value: `${summary.overallMaxGap}` },
    { label: 'BERUNTUN', value: `${summary.totalBackToBack}` },
  ]
  const pillW = 96
  const pillGap = 10
  const startPillX = canvasW - padX - (statItems.length * pillW + (statItems.length - 1) * pillGap)
  statItems.forEach((item, i) => {
    const px = startPillX + i * (pillW + pillGap)
    drawRoundedRect(ctx, px, 40, pillW, 68, 14)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)'
    ctx.fill()
    ctx.fillStyle = '#FFFFFF'
    ctx.font = `800 28px ${font}`
    ctx.textAlign = 'center'
    ctx.fillText(item.value, px + pillW / 2, 66)
    ctx.fillStyle = '#A7F3D0'
    ctx.font = `700 10.5px ${font}`
    ctx.fillText(item.label, px + pillW / 2, 93)
  })
  ctx.textAlign = 'left'

  // Session Groups + Match Cards
  let cursorY = headerH + 30
  sessionGroups.forEach((group, gIdx) => {
    // Session Header Bar
    drawRoundedRect(ctx, padX, cursorY, contentW, sessionHeaderH, 10)
    ctx.fillStyle = '#065F46'
    ctx.fill()

    ctx.fillStyle = '#FFFFFF'
    ctx.font = `800 15px ${font}`
    ctx.fillText(`SESI ${group.sessionNumber}`, padX + 16, cursorY + sessionHeaderH / 2 + 0.5)

    ctx.textAlign = 'right'
    ctx.fillStyle = '#A7F3D0'
    ctx.font = `700 12.5px ${font}`
    const suffix = summary.sessionsAreExactPerTeam ? ' • Setiap tim main 1×' : ''
    ctx.fillText(`${group.matches.length} pertandingan${suffix}`, padX + contentW - 16, cursorY + sessionHeaderH / 2 + 0.5)
    ctx.textAlign = 'left'

    cursorY += sessionHeaderH + 10

    group.matches.forEach((m, idx) => {
      const r = Math.floor(idx / cols)
      const c = idx % cols
      const x = padX + c * (matchCardW + gapX)
      const y = cursorY + r * (matchCardH + gapY)

      drawRoundedRect(ctx, x, y, matchCardW, matchCardH, 14)
      ctx.fillStyle = '#FFFFFF'
      ctx.fill()
      ctx.strokeStyle = '#DCE5DF'
      ctx.lineWidth = 1.5
      ctx.stroke()

      drawRoundedRect(ctx, x + 12, y + 14, 68, 46, 10)
      ctx.fillStyle = '#0F172A'
      ctx.fill()
      ctx.fillStyle = '#94A3B8'
      ctx.font = `700 9.5px ${font}`
      ctx.textAlign = 'center'
      ctx.fillText('MATCH', x + 46, y + 27)
      ctx.fillStyle = '#FFFFFF'
      ctx.font = `800 18px ${font}`
      ctx.fillText(`#${m.matchNumber}`, x + 46, y + 46)

      const pHome = getTeamPalette(m.homeTeamIndex)
      const pAway = getTeamPalette(m.awayTeamIndex)

      const rightAreaStart = x + 92
      const rightAreaW = matchCardW - 106
      const timeH = m.startTime ? 18 : 0
      const centerY = y + (matchCardH - timeH) / 2 + 2

      const pillTeamW = Math.min(180, (rightAreaW - 40) / 2)
      const homeLabel = getTeamDisplayName(m.homeTeamIndex, teamNames)
      const awayLabel = getTeamDisplayName(m.awayTeamIndex, teamNames)
      drawRoundedRect(ctx, rightAreaStart, centerY - 19, pillTeamW, 38, 10)
      ctx.fillStyle = pHome.badgeBg
      ctx.fill()
      ctx.fillStyle = pHome.headerBg
      ctx.font = `800 ${homeLabel.length > 11 ? 13 : 15}px ${font}`
      ctx.fillText(truncateText(ctx, homeLabel, pillTeamW - 12), rightAreaStart + pillTeamW / 2, centerY + 1)

      ctx.fillStyle = '#64748B'
      ctx.font = `800 12.5px ${font}`
      ctx.fillText('VS', rightAreaStart + rightAreaW / 2, centerY + 1)

      const awayX = rightAreaStart + rightAreaW - pillTeamW
      drawRoundedRect(ctx, awayX, centerY - 19, pillTeamW, 38, 10)
      ctx.fillStyle = pAway.badgeBg
      ctx.fill()
      ctx.fillStyle = pAway.headerBg
      ctx.font = `800 ${awayLabel.length > 11 ? 13 : 15}px ${font}`
      ctx.fillText(truncateText(ctx, awayLabel, pillTeamW - 12), awayX + pillTeamW / 2, centerY + 1)

      if (m.startTime && m.endTime) {
        ctx.fillStyle = '#475569'
        ctx.font = `600 11.5px ${font}`
        ctx.fillText(`${m.startTime} – ${m.endTime}`, rightAreaStart + rightAreaW / 2, y + matchCardH - 12)
      }

      ctx.textAlign = 'left'
    })

    const rowsInGroup = Math.ceil(group.matches.length / cols)
    cursorY += rowsInGroup * matchCardH + (rowsInGroup - 1) * gapY
    if (gIdx < sessionGroups.length - 1) cursorY += sessionGap
  })

  // Team Fairness Strip
  const statsY = cursorY + 30
  drawRoundedRect(ctx, padX, statsY, contentW, statsRowH, 16)
  ctx.fillStyle = '#FFFFFF'
  ctx.fill()
  ctx.strokeStyle = '#DCE5DF'
  ctx.lineWidth = 1.5
  ctx.stroke()

  ctx.fillStyle = '#0F172A'
  ctx.font = `800 14px ${font}`
  ctx.fillText('RINGKASAN JATAH & JEDA PER TIM', padX + 22, statsY + 26)

  const chipGap = 10
  const chipCols = Math.min(summary.stats.length, 10)
  const chipW = (contentW - 44 - (chipCols - 1) * chipGap) / chipCols
  summary.stats.slice(0, 10).forEach((st, i) => {
    const pal = getTeamPalette(st.teamIndex)
    const cx = padX + 22 + i * (chipW + chipGap)
    const cy = statsY + 42
    drawRoundedRect(ctx, cx, cy, chipW, 36, 9)
    ctx.fillStyle = pal.softBg
    ctx.fill()
    ctx.strokeStyle = pal.border
    ctx.lineWidth = 1.2
    ctx.stroke()

    ctx.fillStyle = pal.headerBg
    ctx.font = `800 12px ${font}`
    const stLabel = getTeamDisplayName(st.teamIndex, teamNames)
    ctx.fillText(truncateText(ctx, stLabel, chipW - 72), cx + 10, cy + 19)

    ctx.textAlign = 'right'
    ctx.fillStyle = '#334155'
    ctx.font = `600 11.5px ${font}`
    ctx.fillText(`${st.played}× • jeda ${st.maxGap}`, cx + chipW - 10, cy + 19)
    ctx.textAlign = 'left'
  })

  ctx.fillStyle = '#64748B'
  ctx.font = `600 13px ${font}`

  triggerDownload(canvas, 'jadwal-tanding-minisoccer.png')
}
