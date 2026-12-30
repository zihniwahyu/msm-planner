import type { PitchMode, TacticalArrow, TacticalToken } from '../types'
import { getTeamPalette } from './constants'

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

function drawArrowHead(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  size: number
) {
  const angle = Math.atan2(y2 - y1, x2 - x1)
  ctx.beginPath()
  ctx.moveTo(x2, y2)
  ctx.lineTo(x2 - size * Math.cos(angle - Math.PI / 6), y2 - size * Math.sin(angle - Math.PI / 6))
  ctx.lineTo(x2 - size * Math.cos(angle + Math.PI / 6), y2 - size * Math.sin(angle + Math.PI / 6))
  ctx.closePath()
  ctx.fill()
}

export function exportTacticsToLandscapePng(params: {
  title: string
  teamName: string
  teamIndex: number
  pitchMode: PitchMode
  formationName: string
  tokens: TacticalToken[]
  arrows: TacticalArrow[]
}) {
  const { title, teamName, teamIndex, pitchMode, formationName, tokens, arrows } = params
  const palette = getTeamPalette(teamIndex)

  const canvasW = 1920
  const canvasH = 1120
  const scale = 2
  const canvas = document.createElement('canvas')
  canvas.width = canvasW * scale
  canvas.height = canvasH * scale
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.scale(scale, scale)

  const font = '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'

  // Background
  ctx.fillStyle = '#0B1F16'
  ctx.fillRect(0, 0, canvasW, canvasH)

  const bgGrad = ctx.createLinearGradient(0, 0, canvasW, canvasH)
  bgGrad.addColorStop(0, '#071710')
  bgGrad.addColorStop(1, '#0F2E1F')
  ctx.fillStyle = bgGrad
  ctx.fillRect(0, 0, canvasW, canvasH)

  // Left Pitch Box (keep exact vertical board proportions inside crisp landscape frame)
  const pitchH = 980
  const pitchW = pitchMode === 'football' ? 760 : 800
  const pitchX = 72
  const pitchY = 70

  // Outer pitch shadow
  ctx.save()
  ctx.shadowColor = 'rgba(0,0,0,0.45)'
  ctx.shadowBlur = 32
  drawRoundedRect(ctx, pitchX, pitchY, pitchW, pitchH, 24)
  ctx.fillStyle = '#15803D'
  ctx.fill()
  ctx.restore()

  // Clip stripes inside pitch
  ctx.save()
  drawRoundedRect(ctx, pitchX, pitchY, pitchW, pitchH, 24)
  ctx.clip()

  const stripeCount = pitchMode === 'football' ? 12 : 10
  const stripeH = pitchH / stripeCount
  for (let i = 0; i < stripeCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#15803D' : '#166534'
    ctx.fillRect(pitchX, pitchY + i * stripeH, pitchW, stripeH + 1)
  }

  // Markings
  const mx = pitchX + 36
  const my = pitchY + 36
  const mw = pitchW - 72
  const mh = pitchH - 72
  ctx.strokeStyle = 'rgba(255,255,255,0.72)'
  ctx.lineWidth = 3.5

  // Touchline
  ctx.strokeRect(mx, my, mw, mh)
  // Halfway line
  ctx.beginPath()
  ctx.moveTo(mx, my + mh / 2)
  ctx.lineTo(mx + mw, my + mh / 2)
  ctx.stroke()
  // Center circle
  const centerR = pitchMode === 'football' ? 88 : 76
  ctx.beginPath()
  ctx.arc(mx + mw / 2, my + mh / 2, centerR, 0, Math.PI * 2)
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(mx + mw / 2, my + mh / 2, 5, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(255,255,255,0.85)'
  ctx.fill()

  // Penalty Boxes (Top & Bottom)
  const penW = pitchMode === 'football' ? mw * 0.62 : mw * 0.56
  const penH = pitchMode === 'football' ? mh * 0.165 : mh * 0.175
  const goalW = pitchMode === 'football' ? mw * 0.28 : mw * 0.30
  const goalH = pitchMode === 'football' ? mh * 0.06 : mh * 0.075

  // Top box
  ctx.strokeRect(mx + (mw - penW) / 2, my, penW, penH)
  ctx.strokeRect(mx + (mw - goalW) / 2, my, goalW, goalH)
  ctx.beginPath()
  ctx.arc(mx + mw / 2, my + penH, pitchMode === 'football' ? 54 : 46, 0, Math.PI)
  ctx.stroke()
  // Bottom box
  ctx.strokeRect(mx + (mw - penW) / 2, my + mh - penH, penW, penH)
  ctx.strokeRect(mx + (mw - goalW) / 2, my + mh - goalH, goalW, goalH)
  ctx.beginPath()
  ctx.arc(mx + mw / 2, my + mh - penH, pitchMode === 'football' ? 54 : 46, Math.PI, Math.PI * 2)
  ctx.stroke()

  // Arrows
  for (const a of arrows) {
    const ax1 = pitchX + (a.x1 / 100) * pitchW
    const ay1 = pitchY + (a.y1 / 100) * pitchH
    const ax2 = pitchX + (a.x2 / 100) * pitchW
    const ay2 = pitchY + (a.y2 / 100) * pitchH
    ctx.strokeStyle = a.color
    ctx.fillStyle = a.color
    ctx.lineWidth = 5
    ctx.setLineDash([12, 8])
    ctx.beginPath()
    ctx.moveTo(ax1, ay1)
    ctx.lineTo(ax2, ay2)
    ctx.stroke()
    ctx.setLineDash([])
    drawArrowHead(ctx, ax1, ay1, ax2, ay2, 18)
  }

  // Player Tokens
  for (const tok of tokens) {
    const tx = pitchX + (tok.x / 100) * pitchW
    const ty = pitchY + (tok.y / 100) * pitchH

    ctx.save()
    ctx.shadowColor = 'rgba(0,0,0,0.35)'
    ctx.shadowBlur = 12
    ctx.shadowOffsetY = 4
    ctx.beginPath()
    ctx.arc(tx, ty, 27, 0, Math.PI * 2)
    ctx.fillStyle = tok.isGk ? '#D97706' : palette.headerBg
    ctx.fill()
    ctx.restore()

    ctx.beginPath()
    ctx.arc(tx, ty, 27, 0, Math.PI * 2)
    ctx.strokeStyle = '#FFFFFF'
    ctx.lineWidth = 3.5
    ctx.stroke()

    ctx.fillStyle = '#FFFFFF'
    ctx.font = `800 14px ${font}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(tok.role.slice(0, 4), tx, ty + 0.5)

    // Name label pill underneath
    const pillText = (tok.label.trim() || tok.role).slice(0, 14)
    ctx.font = `700 13.5px ${font}`
    const tw = Math.max(58, ctx.measureText(pillText).width + 20)
    drawRoundedRect(ctx, tx - tw / 2, ty + 32, tw, 24, 8)
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)'
    ctx.fill()
    ctx.fillStyle = '#FFFFFF'
    ctx.fillText(pillText, tx, ty + 44.5)
  }

  ctx.restore()

  // Right Info Sidebar
  const sideX = pitchX + pitchW + 64
  const sideW = canvasW - sideX - 72
  ctx.textAlign = 'left'

  drawRoundedRect(ctx, sideX, 90, 210, 32, 16)
  ctx.fillStyle = 'rgba(16, 185, 129, 0.22)'
  ctx.fill()
  ctx.fillStyle = '#6EE7B7'
  ctx.font = `800 13px ${font}`
  ctx.fillText(
    pitchMode === 'football' ? 'PAPAN SEPAK BOLA (11v11)' : 'PAPAN MINI SOCCER',
    sideX + 16,
    106.5
  )

  ctx.fillStyle = '#FFFFFF'
  ctx.font = `800 50px ${font}`
  ctx.fillText(teamName.slice(0, 20), sideX, 168)

  ctx.fillStyle = '#A7F3D0'
  ctx.font = `600 22px ${font}`
  ctx.fillText(title.slice(0, 36) || 'Mini Soccer Fun Match', sideX, 210)

  // Formation Card
  drawRoundedRect(ctx, sideX, 250, sideW, 110, 20)
  ctx.fillStyle = 'rgba(255,255,255,0.08)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(255,255,255,0.16)'
  ctx.lineWidth = 1.5
  ctx.stroke()

  ctx.fillStyle = '#94A3B8'
  ctx.font = `700 14px ${font}`
  ctx.fillText('FORMASI STRATEGI', sideX + 26, 282)

  ctx.fillStyle = '#FFFFFF'
  ctx.font = `800 44px ${font}`
  ctx.fillText(formationName, sideX + 26, 328)

  ctx.textAlign = 'right'
  ctx.fillStyle = '#6EE7B7'
  ctx.font = `700 18px ${font}`
  ctx.fillText(`${tokens.length} Pemain di Lapangan`, sideX + sideW - 26, 320)
  ctx.textAlign = 'left'

  // Lineup List Card
  const listY = 392
  const listH = Math.min(620, 74 + tokens.length * 46)
  drawRoundedRect(ctx, sideX, listY, sideW, listH, 20)
  ctx.fillStyle = 'rgba(255,255,255,0.06)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(255,255,255,0.12)'
  ctx.stroke()

  ctx.fillStyle = '#A7F3D0'
  ctx.font = `800 14px ${font}`
  ctx.fillText('SUSUNAN PEMAIN & POSISI', sideX + 26, listY + 34)

  tokens.forEach((tok, i) => {
    const ry = listY + 62 + i * 46
    if (ry + 38 > listY + listH) return

    drawRoundedRect(ctx, sideX + 20, ry, sideW - 40, 38, 10)
    ctx.fillStyle = tok.isGk ? 'rgba(217, 119, 6, 0.22)' : 'rgba(255,255,255,0.06)'
    ctx.fill()

    drawRoundedRect(ctx, sideX + 30, ry + 7, 54, 24, 6)
    ctx.fillStyle = tok.isGk ? '#D97706' : palette.headerBg
    ctx.fill()
    ctx.fillStyle = '#FFFFFF'
    ctx.font = `800 12px ${font}`
    ctx.textAlign = 'center'
    ctx.fillText(tok.role, sideX + 57, ry + 19.5)
    ctx.textAlign = 'left'

    ctx.fillStyle = '#FFFFFF'
    ctx.font = `700 16px ${font}`
    ctx.fillText(tok.label.trim() || tok.role, sideX + 98, ry + 19.5)
  })

  // Footer
  ctx.fillStyle = '#6EE7B7'
  ctx.font = `600 14px ${font}`
  ctx.fillText('Dibuat dengan MiniSoccer Planner', sideX, 1042)

  const link = document.createElement('a')
  const safeName = teamName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  link.download = `papan-strategi-${safeName || 'tim'}-${formationName}.png`
  link.href = canvas.toDataURL('image/png')
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}
