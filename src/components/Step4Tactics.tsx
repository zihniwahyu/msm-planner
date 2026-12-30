import { useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  Download,
  Eraser,
  Hand,
  Move,
  Pencil,
  RefreshCw,
  Trash2,
  Undo2,
  Users,
} from 'lucide-react'
import type {
  PitchMode,
  PlayerItem,
  TacticalArrow,
  TacticalToken,
  TeamSetupConfig,
  TeamTacticsState,
} from '../types'
import {
  getGkSlotKey,
  getTeamBadgeText,
  getTeamDisplayName,
  getTeamPalette,
  getTotalFormationSlots,
} from '../utils/constants'
import { exportTacticsToLandscapePng } from '../utils/exportTactics'
import {
  buildTokensFromPreset,
  detectPitchMode,
  getDefaultPreset,
  getPresetsForMode,
  getTeamOutfieldPlayers,
  isPlaceholderLabel,
} from '../utils/tactics'

interface Step4TacticsProps {
  setup: TeamSetupConfig
  outfieldPlayers: PlayerItem[]
  gkPlayers: PlayerItem[]
  assignments: Record<string, string | null>
  tacticsByTeam: Record<number, TeamTacticsState>
  onUpdateTeamTactics: (teamIndex: number, next: TeamTacticsState) => void
  onBack: () => void
  onNotify: (msg: string) => void
}

const ARROW_COLORS = [
  { label: 'Kuning', hex: '#FACC15' },
  { label: 'Putih', hex: '#FFFFFF' },
  { label: 'Merah', hex: '#F87171' },
  { label: 'Biru', hex: '#38BDF8' },
]

export function Step4Tactics({
  setup,
  outfieldPlayers,
  gkPlayers,
  assignments,
  tacticsByTeam,
  onUpdateTeamTactics,
  onBack,
  onNotify,
}: Step4TacticsProps) {
  const [activeTeamIdx, setActiveTeamIdx] = useState(0)
  const [toolMode, setToolMode] = useState<'move' | 'arrow'>('move')
  const [arrowColor, setArrowColor] = useState('#FACC15')
  const [selectedTokenId, setSelectedTokenId] = useState<string | null>(null)
  const [draggingTokenId, setDraggingTokenId] = useState<string | null>(null)
  const [drawingArrow, setDrawingArrow] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null)

  const pitchRef = useRef<HTMLDivElement | null>(null)

  const outfieldCount = Math.max(1, getTotalFormationSlots(setup.positions) || setup.playersPerTeam || 6)
  const autoMode = detectPitchMode(outfieldCount)

  const gkList = useMemo(() => {
    const gkMap = new Map(gkPlayers.map((g) => [g.id, g]))
    const assigned: PlayerItem[] = []
    for (let i = 0; i < Math.max(0, setup.gkCount); i++) {
      const pid = assignments[getGkSlotKey(i)]
      if (pid && gkMap.has(pid)) assigned.push(gkMap.get(pid)!)
    }
    return assigned.length > 0 ? assigned : gkPlayers
  }, [gkPlayers, setup.gkCount, assignments])

  const activeTeamPlayers = useMemo(
    () =>
      getTeamOutfieldPlayers({
        teamIndex: activeTeamIdx,
        setup,
        outfieldPlayers,
        assignments,
      }),
    [activeTeamIdx, setup, outfieldPlayers, assignments]
  )

  // Compute current team tactics (auto-hydrating placeholder tokens from Step 2!)
  const currentTactics: TeamTacticsState = useMemo(() => {
    const saved = tacticsByTeam[activeTeamIdx]
    const defaultGk = gkList[activeTeamIdx % Math.max(1, gkList.length)]
    if (saved && saved.tokens.length > 0) {
      const hasPlaceholderOutfield = saved.tokens.some((t) => !t.isGk && isPlaceholderLabel(t))
      const hasPlaceholderGk = saved.tokens.some((t) => t.isGk && isPlaceholderLabel(t))
      if (
        (hasPlaceholderOutfield && activeTeamPlayers.length > 0) ||
        (hasPlaceholderGk && defaultGk)
      ) {
        const preset =
          getPresetsForMode(saved.pitchMode).find((p) => p.id === saved.formationId) ??
          getDefaultPreset(saved.pitchMode, outfieldCount)
        return {
          ...saved,
          tokens: buildTokensFromPreset({
            preset,
            existingTokens: saved.tokens,
            teamPlayers: activeTeamPlayers,
            defaultGk,
            preservePositions: true,
          }),
        }
      }
      return saved
    }
    const mode = autoMode
    const preset = getDefaultPreset(mode, outfieldCount)
    return {
      pitchMode: mode,
      formationId: preset.id,
      tokens: buildTokensFromPreset({
        preset,
        teamPlayers: activeTeamPlayers,
        defaultGk,
      }),
      arrows: [],
    }
  }, [tacticsByTeam, activeTeamIdx, autoMode, outfieldCount, activeTeamPlayers, gkList])

  const palette = getTeamPalette(activeTeamIdx)
  const activeTeamName = getTeamDisplayName(activeTeamIdx, setup.teamNames)
  const availablePresets = useMemo(() => {
    const exact = getPresetsForMode(currentTactics.pitchMode, outfieldCount)
    const allInMode = getPresetsForMode(currentTactics.pitchMode)
    // Show exact match first, and if user switched pitch mode manually, show all for that mode
    return exact.length > 0 && exact.length !== allInMode.length
      ? [...exact, ...allInMode.filter((p) => !exact.some((e) => e.id === p.id))]
      : allInMode
  }, [currentTactics.pitchMode, outfieldCount])

  const currentPreset = availablePresets.find((p) => p.id === currentTactics.formationId) ?? availablePresets[0]
  const selectedToken = currentTactics.tokens.find((t) => t.id === selectedTokenId) ?? null

  const commit = (next: TeamTacticsState) => {
    onUpdateTeamTactics(activeTeamIdx, next)
  }

  const switchPitchMode = (mode: PitchMode) => {
    if (mode === currentTactics.pitchMode) return
    const targetOutfield = mode === 'football' ? (outfieldCount >= 9 ? outfieldCount : 10) : (outfieldCount <= 8 ? outfieldCount : 6)
    const preset = getDefaultPreset(mode, targetOutfield)
    const tokens = buildTokensFromPreset({
      preset,
      existingTokens: currentTactics.tokens,
      teamPlayers: activeTeamPlayers,
      defaultGk: gkList[activeTeamIdx % Math.max(1, gkList.length)],
    })
    commit({ pitchMode: mode, formationId: preset.id, tokens, arrows: [] })
    setSelectedTokenId(null)
    onNotify(`Lapangan diganti ke ${mode === 'football' ? 'Sepak Bola (11v11)' : 'Mini Soccer'} (${preset.name}).`)
  }

  const applyFormation = (presetId: string) => {
    const preset = availablePresets.find((p) => p.id === presetId)
    if (!preset) return
    const tokens = buildTokensFromPreset({
      preset,
      existingTokens: currentTactics.tokens,
      teamPlayers: activeTeamPlayers,
      defaultGk: gkList[activeTeamIdx % Math.max(1, gkList.length)],
    })
    commit({ ...currentTactics, formationId: preset.id, tokens })
    setSelectedTokenId(null)
    onNotify(`Formasi ${preset.name} diterapkan untuk ${activeTeamName}.`)
  }

  const handleSnapToFormation = () => {
    if (!currentPreset) return
    const tokens = currentTactics.tokens.map((tok, idx) => {
      const slot = currentPreset.slots[idx]
      if (!slot) return tok
      return {
        ...tok,
        x: slot.x,
        y: slot.y,
      }
    })
    commit({ ...currentTactics, tokens })
    onNotify(`Posisi dikembalikan rapi ke formasi ${currentPreset.name} (nama tetap tersimpan).`)
  }

  const handleSyncPlayersFromStep2 = () => {
    if (!currentPreset) return
    const tokens = buildTokensFromPreset({
      preset: currentPreset,
      existingTokens: currentTactics.tokens,
      teamPlayers: activeTeamPlayers,
      defaultGk: gkList[activeTeamIdx % Math.max(1, gkList.length)],
      preservePositions: true,
      forceSyncFromStep2: true,
    })
    commit({ ...currentTactics, tokens })
    onNotify(
      activeTeamPlayers.length > 0
        ? `${activeTeamPlayers.length} pemain ${activeTeamName} ditarik otomatis dari Step 2!`
        : `Belum ada pemain untuk ${activeTeamName} di Step 2.`
    )
  }

  const updateToken = (id: string, patch: Partial<TacticalToken>) => {
    commit({
      ...currentTactics,
      tokens: currentTactics.tokens.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    })
  }

  const getRelativePercent = (clientX: number, clientY: number): { x: number; y: number } | null => {
    const rect = pitchRef.current?.getBoundingClientRect()
    if (!rect || rect.width === 0 || rect.height === 0) return null
    const x = Math.min(94, Math.max(6, ((clientX - rect.left) / rect.width) * 100))
    const y = Math.min(94, Math.max(6, ((clientY - rect.top) / rect.height) * 100))
    return { x, y }
  }

  // Pointer handlers for smooth mouse + touch dragging & arrow drawing
  const handleTokenPointerDown = (e: React.PointerEvent, tokenId: string) => {
    if (toolMode === 'arrow') return
    e.stopPropagation()
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    setSelectedTokenId(tokenId)
    setDraggingTokenId(tokenId)
  }

  const handlePitchPointerDown = (e: React.PointerEvent) => {
    if (toolMode === 'arrow') {
      const pos = getRelativePercent(e.clientX, e.clientY)
      if (!pos) return
      ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
      setDrawingArrow({ x1: pos.x, y1: pos.y, x2: pos.x, y2: pos.y })
      return
    }
    setSelectedTokenId(null)
  }

  const handlePitchPointerMove = (e: React.PointerEvent) => {
    if (draggingTokenId && toolMode === 'move') {
      const pos = getRelativePercent(e.clientX, e.clientY)
      if (!pos) return
      updateToken(draggingTokenId, { x: pos.x, y: pos.y })
      return
    }
    if (drawingArrow && toolMode === 'arrow') {
      const pos = getRelativePercent(e.clientX, e.clientY)
      if (!pos) return
      setDrawingArrow((prev) => (prev ? { ...prev, x2: pos.x, y2: pos.y } : null))
    }
  }

  const handlePitchPointerUp = () => {
    if (draggingTokenId) {
      setDraggingTokenId(null)
    }
    if (drawingArrow) {
      const dist = Math.hypot(drawingArrow.x2 - drawingArrow.x1, drawingArrow.y2 - drawingArrow.y1)
      if (dist >= 5) {
        const newArrow: TacticalArrow = {
          id: `arr-${Date.now().toString(36)}`,
          ...drawingArrow,
          color: arrowColor,
        }
        commit({ ...currentTactics, arrows: [...currentTactics.arrows, newArrow] })
      }
      setDrawingArrow(null)
    }
  }

  const handleUndoArrow = () => {
    if (currentTactics.arrows.length === 0) return
    commit({ ...currentTactics, arrows: currentTactics.arrows.slice(0, -1) })
  }

  const handleClearArrows = () => {
    if (currentTactics.arrows.length === 0) return
    commit({ ...currentTactics, arrows: [] })
  }

  const handleExportPng = () => {
    exportTacticsToLandscapePng({
      title: setup.eventTitle || 'Mini Soccer Fun Match',
      teamName: activeTeamName,
      teamIndex: activeTeamIdx,
      pitchMode: currentTactics.pitchMode,
      formationName: currentPreset?.name ?? 'Custom',
      tokens: currentTactics.tokens,
      arrows: currentTactics.arrows,
    })
    onNotify(`Papan strategi ${activeTeamName} berhasil diunduh (PNG)!`)
  }

  const isFootball = currentTactics.pitchMode === 'football'

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:py-7">
      {/* Header Bar */}
      <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">
                Papan Strategi &amp; Formasi
              </h1>
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-emerald-800">
                Opsional
              </span>
            </div>
            <p className="text-xs font-medium text-slate-500">
              {currentTactics.pitchMode === autoMode ? 'Otomatis terdeteksi ' : 'Mode aktif: '}
              <strong className="text-slate-700">
                {isFootball ? 'Sepak Bola' : 'Mini Soccer'}
              </strong>{' '}
              ({currentTactics.tokens.length} pemain di lapangan termasuk GK). Geser bebas atau
              pilih preset formasi!
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Pitch Mode Toggle */}
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5">
            <button
              type="button"
              onClick={() => switchPitchMode('minisoccer')}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                !isFootball
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Mini Soccer
            </button>
            <button
              type="button"
              onClick={() => switchPitchMode('football')}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                isFootball
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sepak Bola (11v11)
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportPng}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-slate-800"
          >
            <Download className="h-4 w-4" />
            Download PNG Strategi
          </button>
        </div>
      </div>

      {/* Team Switcher Pills */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600">
          <Users className="h-3.5 w-3.5 text-emerald-700" />
          Pilih Tim:
        </span>
        {Array.from({ length: setup.teamCount }, (_, idx) => {
          const pal = getTeamPalette(idx)
          const isActive = activeTeamIdx === idx
          return (
            <button
              key={idx}
              type="button"
              onClick={() => {
                setActiveTeamIdx(idx)
                setSelectedTokenId(null)
              }}
              style={
                isActive
                  ? { backgroundColor: pal.headerBg, borderColor: pal.headerBg }
                  : { backgroundColor: '#FFFFFF', borderColor: pal.border, color: pal.headerBg }
              }
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                isActive ? 'text-white shadow-sm' : 'hover:opacity-85'
              }`}
            >
              <span
                className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] ${
                  isActive ? 'bg-white/25 text-white' : 'bg-slate-100'
                }`}
              >
                {getTeamBadgeText(idx, setup.teamNames)}
              </span>
              {getTeamDisplayName(idx, setup.teamNames)}
            </button>
          )
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Interactive Pitch Board */}
        <div className="lg:col-span-7 xl:col-span-7">
          {/* Toolbar above pitch */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-xs">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setToolMode('move')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  toolMode === 'move'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Move className="h-3.5 w-3.5" />
                Geser Pemain
              </button>
              <button
                type="button"
                onClick={() => setToolMode('arrow')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  toolMode === 'arrow'
                    ? 'bg-amber-500 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Pencil className="h-3.5 w-3.5" />
                Gambar Panah
              </button>
            </div>

            <div className="flex items-center gap-2">
              {toolMode === 'arrow' && (
                <div className="flex items-center gap-1">
                  {ARROW_COLORS.map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => setArrowColor(c.hex)}
                      title={c.label}
                      style={{ backgroundColor: c.hex }}
                      className={`h-5 w-5 rounded-full border-2 transition ${
                        arrowColor === c.hex ? 'scale-110 border-slate-900' : 'border-slate-300'
                      }`}
                    />
                  ))}
                </div>
              )}
              <button
                type="button"
                onClick={handleSnapToFormation}
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100"
                title="Kembalikan semua lingkaran ke posisi formasi rapi tanpa menghapus nama"
              >
                <RefreshCw className="h-3 w-3" />
                Reset Posisi
              </button>
              <button
                type="button"
                disabled={currentTactics.arrows.length === 0}
                onClick={handleUndoArrow}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-35"
                title="Undo panah terakhir"
              >
                <Undo2 className="h-3 w-3" />
                Undo
              </button>
              <button
                type="button"
                disabled={currentTactics.arrows.length === 0}
                onClick={handleClearArrows}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-35"
              >
                <Eraser className="h-3 w-3" />
                Hapus
              </button>
            </div>
          </div>

          {/* Pitch Container */}
          <div className="mx-auto max-w-[490px]">
            <div
              ref={pitchRef}
              onPointerDown={handlePitchPointerDown}
              onPointerMove={handlePitchPointerMove}
              onPointerUp={handlePitchPointerUp}
              onPointerCancel={handlePitchPointerUp}
              className={`relative w-full select-none overflow-hidden rounded-2xl border-4 border-emerald-950/80 shadow-xl ${
                toolMode === 'arrow' ? 'cursor-crosshair' : 'cursor-default'
              } ${isFootball ? 'aspect-[68/92]' : 'aspect-[4/5]'}`}
              style={{
                touchAction: 'none',
                backgroundImage: isFootball
                  ? 'repeating-linear-gradient(to bottom, #15803D 0%, #15803D 8.333%, #166534 8.333%, #166534 16.666%)'
                  : 'repeating-linear-gradient(to bottom, #15803D 0%, #15803D 10%, #166534 10%, #166534 20%)',
              }}
            >
              {/* Pitch SVG Markings */}
              <svg
                viewBox="0 0 100 130"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 h-full w-full"
              >
                {/* Outer touchline */}
                <rect x="4" y="4" width="92" height="122" fill="none" stroke="rgba(255,255,255,0.72)" strokeWidth="0.6" />
                {/* Halfway line */}
                <line x1="4" y1="65" x2="96" y2="65" stroke="rgba(255,255,255,0.72)" strokeWidth="0.6" />
                {/* Center circle */}
                <circle
                  cx="50"
                  cy="65"
                  r={isFootball ? 11.5 : 10}
                  fill="none"
                  stroke="rgba(255,255,255,0.72)"
                  strokeWidth="0.6"
                />
                <circle cx="50" cy="65" r="0.9" fill="rgba(255,255,255,0.85)" />

                {/* Top (Opponent) Penalty Box */}
                <rect
                  x={isFootball ? 21 : 25}
                  y="4"
                  width={isFootball ? 58 : 50}
                  height={isFootball ? 20 : 21}
                  fill="none"
                  stroke="rgba(255,255,255,0.72)"
                  strokeWidth="0.6"
                />
                <rect
                  x={isFootball ? 37 : 36}
                  y="4"
                  width={isFootball ? 26 : 28}
                  height={isFootball ? 7.5 : 9}
                  fill="none"
                  stroke="rgba(255,255,255,0.72)"
                  strokeWidth="0.6"
                />
                <path
                  d="M 41 24 A 10 8 0 0 0 59 24"
                  fill="none"
                  stroke="rgba(255,255,255,0.68)"
                  strokeWidth="0.6"
                />
                {/* Goal net top */}
                <rect x="42" y="1.5" width="16" height="2.5" fill="rgba(255,255,255,0.2)" stroke="rgba(255,255,255,0.85)" strokeWidth="0.5" />

                {/* Bottom (Own) Penalty Box */}
                <rect
                  x={isFootball ? 21 : 25}
                  y={isFootball ? 106 : 105}
                  width={isFootball ? 58 : 50}
                  height={isFootball ? 20 : 21}
                  fill="none"
                  stroke="rgba(255,255,255,0.72)"
                  strokeWidth="0.6"
                />
                <rect
                  x={isFootball ? 37 : 36}
                  y={isFootball ? 118.5 : 117}
                  width={isFootball ? 26 : 28}
                  height={isFootball ? 7.5 : 9}
                  fill="none"
                  stroke="rgba(255,255,255,0.72)"
                  strokeWidth="0.6"
                />
                <path
                  d="M 41 106 A 10 8 0 0 1 59 106"
                  fill="none"
                  stroke="rgba(255,255,255,0.68)"
                  strokeWidth="0.6"
                />
                {/* Goal net bottom */}
                <rect x="42" y="126" width="16" height="2.5" fill="rgba(255,255,255,0.2)" stroke="rgba(255,255,255,0.85)" strokeWidth="0.5" />

                {/* Corner arcs for football */}
                {isFootball && (
                  <>
                    <path d="M 4 7 A 3 3 0 0 0 7 4" fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth="0.5" />
                    <path d="M 93 4 A 3 3 0 0 0 96 7" fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth="0.5" />
                    <path d="M 4 123 A 3 3 0 0 1 7 126" fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth="0.5" />
                    <path d="M 93 126 A 3 3 0 0 1 96 123" fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth="0.5" />
                  </>
                )}
              </svg>

              {/* Tactical Arrows SVG Overlay */}
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 h-full w-full"
              >
                <defs>
                  {ARROW_COLORS.map((c) => (
                    <marker
                      key={c.hex}
                      id={`arrow-${c.hex.slice(1)}`}
                      markerWidth="5"
                      markerHeight="5"
                      refX="3.5"
                      refY="2.5"
                      orient="auto"
                    >
                      <path d="M0,0 L5,2.5 L0,5 Z" fill={c.hex} />
                    </marker>
                  ))}
                </defs>
                {currentTactics.arrows.map((a) => (
                  <line
                    key={a.id}
                    x1={a.x1}
                    y1={a.y1}
                    x2={a.x2}
                    y2={a.y2}
                    stroke={a.color}
                    strokeWidth="0.9"
                    strokeDasharray="2 1.2"
                    markerEnd={`url(#arrow-${a.color.slice(1)})`}
                  />
                ))}
                {drawingArrow && (
                  <line
                    x1={drawingArrow.x1}
                    y1={drawingArrow.y1}
                    x2={drawingArrow.x2}
                    y2={drawingArrow.y2}
                    stroke={arrowColor}
                    strokeWidth="0.95"
                    strokeDasharray="2 1.2"
                    markerEnd={`url(#arrow-${arrowColor.slice(1)})`}
                  />
                )}
              </svg>

              {/* Pitch Attack Direction Badge */}
              <div className="pointer-events-none absolute left-3 top-2.5 rounded-md bg-black/35 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white/90">
                ↑ Arah Serang · {currentPreset?.name}
              </div>

              {/* Draggable Player Tokens */}
              {currentTactics.tokens.map((tok) => {
                const isSelected = selectedTokenId === tok.id
                const isDragging = draggingTokenId === tok.id

                return (
                  <div
                    key={tok.id}
                    onPointerDown={(e) => handleTokenPointerDown(e, tok.id)}
                    style={{
                      left: `${tok.x}%`,
                      top: `${tok.y}%`,
                    }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 transition-transform ${
                      toolMode === 'move' ? 'cursor-grab active:cursor-grabbing' : 'pointer-events-none'
                    } ${isDragging ? 'z-30 scale-110' : isSelected ? 'z-20 scale-105' : 'z-10'}`}
                  >
                    <div className="flex flex-col items-center">
                      <div
                        style={{
                          backgroundColor: tok.isGk ? '#D97706' : palette.headerBg,
                        }}
                        className={`flex h-10 w-10 items-center justify-center rounded-full border-2 text-[10px] font-extrabold text-white shadow-lg sm:h-11 sm:w-11 sm:text-[11px] ${
                          isSelected
                            ? 'border-yellow-300 ring-4 ring-yellow-300/45'
                            : 'border-white'
                        }`}
                      >
                        {tok.role.slice(0, 4)}
                      </div>
                      <span className="mt-1 max-w-[82px] truncate rounded-md bg-slate-950/85 px-1.5 py-0.5 text-[10px] font-bold text-white shadow-sm">
                        {tok.label.trim() || tok.role}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
            <p className="mt-2.5 text-center text-[11px] font-medium text-slate-500">
              {toolMode === 'move'
                ? 'Seret lingkaran pemain untuk mengatur posisi • Klik pemain untuk edit nama atau peran.'
                : 'Tarik garis di atas lapangan untuk menggambar panah pergerakan / umpan.'}
            </p>
          </div>
        </div>

        {/* Right: Formation Presets + Selected Token Editor + GK/Team Quick Assign */}
        <div className="space-y-4 lg:col-span-5 xl:col-span-5">
          {/* Formation Presets Card */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-extrabold text-slate-900">
                  Preset Formasi Ideal ({isFootball ? 'Sepak Bola' : 'Mini Soccer'})
                </h2>
                <p className="text-[11px] text-slate-500">
                  Pilih formasi untuk menata posisi pemain secara otomatis.
                </p>
              </div>
              <button
                type="button"
                onClick={handleSyncPlayersFromStep2}
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100"
                title="Ambil ulang nama pemain tim ini dari Step 2"
              >
                <RefreshCw className="h-3 w-3" />
                Tarik Nama Step 2
              </button>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {availablePresets.map((preset) => {
                const isActive = currentPreset?.id === preset.id
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyFormation(preset.id)}
                    className={`rounded-xl border p-2.5 text-left transition ${
                      isActive
                        ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                        : 'border-slate-200 bg-slate-50/70 text-slate-800 hover:border-emerald-400 hover:bg-emerald-50/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-sm font-extrabold">{preset.name}</span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${
                          isActive ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {preset.outfieldCount}+GK
                      </span>
                    </div>
                    <div
                      className={`mt-1 line-clamp-2 text-[10px] leading-snug ${
                        isActive ? 'text-emerald-100' : 'text-slate-500'
                      }`}
                    >
                      {preset.description}
                    </div>
                  </button>
                )
              })}
            </div>
          </section>

          {/* Selected Token Editor */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm">
            <h2 className="text-sm font-extrabold text-slate-900">
              Edit Pemain Terpilih
            </h2>
            {!selectedToken ? (
              <p className="mt-2 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-3 text-xs text-slate-500">
                Klik salah satu lingkaran pemain di lapangan untuk mengubah <strong>nama</strong>{' '}
                atau <strong>label posisi</strong> (misal CB, CDM, CAM, ST).
              </p>
            ) : (
              <div className="mt-3 space-y-3">
                <div className="grid grid-cols-3 gap-2">
                  <label className="col-span-1">
                    <span className="mb-1 block text-[11px] font-bold text-slate-600">Posisi</span>
                    <input
                      type="text"
                      maxLength={4}
                      value={selectedToken.role}
                      onChange={(e) =>
                        updateToken(selectedToken.id, { role: e.target.value.toUpperCase() })
                      }
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-center text-xs font-extrabold uppercase text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
                    />
                  </label>
                  <label className="col-span-2">
                    <span className="mb-1 block text-[11px] font-bold text-slate-600">Nama Pemain</span>
                    <input
                      type="text"
                      maxLength={16}
                      value={selectedToken.label}
                      onChange={(e) => updateToken(selectedToken.id, { label: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
                    />
                  </label>
                </div>

                {/* Quick pick GK if GK token selected */}
                {selectedToken.isGk && gkList.length > 0 && (
                  <div>
                    <div className="mb-1.5 flex items-center gap-1 text-[11px] font-bold text-amber-900">
                      <Hand className="h-3 w-3 text-amber-600" />
                      Pilih cepat dari Daftar Kiper:
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {gkList.map((gk) => (
                        <button
                          key={gk.id}
                          type="button"
                          onClick={() =>
                            updateToken(selectedToken.id, {
                              label: gk.name.slice(0, 12),
                              playerId: gk.id,
                            })
                          }
                          className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-900 hover:bg-amber-100"
                        >
                          {gk.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Quick pick player from Step 2 team list */}
                {!selectedToken.isGk && activeTeamPlayers.length > 0 && (
                  <div>
                    <div className="mb-1.5 text-[11px] font-bold text-slate-600">
                      Ganti cepat dari pemain {activeTeamName}:
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {activeTeamPlayers.map(({ player, posName }) => (
                        <button
                          key={player.id}
                          type="button"
                          onClick={() =>
                            updateToken(selectedToken.id, {
                              label: player.name.split(/\s+/)[0].slice(0, 12),
                              playerId: player.id,
                            })
                          }
                          className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
                        >
                          {player.name}{' '}
                          <span className="text-[9px] text-slate-400">({posName})</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Inline Editable Lineup List */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-extrabold text-slate-900">
                  Isi Nama per Posisi ({currentTactics.tokens.length})
                </h2>
                <p className="text-[11px] text-slate-500">
                  {activeTeamPlayers.length > 0 ? (
                    <>
                      <span className="font-bold text-emerald-700">
                        ✓ {activeTeamPlayers.length} pemain dari Step 2
                      </span>{' '}
                      terpetakan otomatis sesuai posisi. Tetap bisa diubah manual.
                    </>
                  ) : (
                    <>
                      Belum ada pemain untuk <strong>{activeTeamName}</strong> di Step 2 — ketik
                      manual atau isi tim dulu di Pembagian Posisi.
                    </>
                  )}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSnapToFormation}
                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100"
                  title="Rapikan titik pemain kembali ke posisi awal formasi tanpa menghapus nama"
                >
                  <RefreshCw className="h-3 w-3" />
                  Rapikan Posisi
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const preset = currentPreset ?? getDefaultPreset(currentTactics.pitchMode, outfieldCount)
                    commit({
                      pitchMode: currentTactics.pitchMode,
                      formationId: preset.id,
                      tokens: buildTokensFromPreset({
                        preset,
                        teamPlayers: activeTeamPlayers,
                        defaultGk: gkList[activeTeamIdx % Math.max(1, gkList.length)],
                      }),
                      arrows: [],
                    })
                    setSelectedTokenId(null)
                    onNotify('Posisi, nama & panah direset ke awal formasi.')
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100"
                  title="Reset posisi, panah & kembalikan nama dari Step 2"
                >
                  <Trash2 className="h-3 w-3" />
                  Reset Semua
                </button>
              </div>
            </div>
            <div className="grid gap-1.5 sm:grid-cols-2">
              {currentTactics.tokens.map((tok) => {
                const isSelected = selectedTokenId === tok.id
                return (
                  <div
                    key={tok.id}
                    onClick={() => setSelectedTokenId(tok.id)}
                    className={`flex items-center gap-2 rounded-xl border px-2 py-1.5 transition ${
                      isSelected
                        ? 'border-emerald-500 bg-emerald-50 ring-1 ring-emerald-400'
                        : tok.isGk
                          ? 'border-amber-200 bg-amber-50/50 focus-within:border-amber-400 focus-within:bg-amber-50'
                          : 'border-slate-200 bg-slate-50/60 focus-within:border-emerald-400 focus-within:bg-white'
                    }`}
                  >
                    <span
                      style={!tok.isGk ? { backgroundColor: palette.headerBg } : undefined}
                      className={`w-10 shrink-0 rounded-md py-1 text-center text-[10px] font-extrabold text-white ${
                        tok.isGk ? 'bg-amber-600' : ''
                      }`}
                    >
                      {tok.role}
                    </span>
                    <input
                      type="text"
                      maxLength={16}
                      value={tok.label}
                      onFocus={() => setSelectedTokenId(tok.id)}
                      onChange={(e) => updateToken(tok.id, { label: e.target.value })}
                      placeholder={`Nama ${tok.role}`}
                      className="min-w-0 flex-1 bg-transparent text-xs font-bold text-slate-900 placeholder:font-medium placeholder:text-slate-400 focus:outline-none"
                    />
                  </div>
                )
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
