import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Columns3,
  Download,
  Eraser,
  GripVertical,
  Hand,
  LayoutGrid,
  Pencil,
  Shuffle,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react'
import type { PlayerItem, TeamSetupConfig } from '../types'
import {
  getGkSlotKey,
  getOutfieldSlotKey,
  getTeamBadgeText,
  getTeamDisplayName,
  getTeamLetter,
  getTeamPalette,
  getTotalFormationSlots,
  isGkSlotKey,
} from '../utils/constants'
import { exportTeamsToLandscapePng } from '../utils/exportImage'
import { createPlayerItems, parsePlayerNames } from '../utils/players'

interface Step2PositionsProps {
  setup: TeamSetupConfig
  outfieldPlayers: PlayerItem[]
  gkPlayers: PlayerItem[]
  assignments: Record<string, string | null>
  onUpdateOutfieldPlayers: (players: PlayerItem[]) => void
  onUpdateGkPlayers: (players: PlayerItem[]) => void
  onUpdateAssignments: (next: Record<string, string | null>) => void
  onRenameTeam: (teamIndex: number, name: string) => void
  onBack: () => void
  onNext: () => void
  onNotify: (msg: string) => void
}

interface DragPayload {
  playerId: string
  role: 'outfield' | 'gk'
  fromSlotKey: string | null
}

const SAMPLE_PLAYERS = [
  'Andi Pratama', 'Budi Santoso', 'Cahyo Nugroho', 'Dedi Kurniawan',
  'Eko Saputra', 'Fajar Ramadhan', 'Gilang Mahendra', 'Hendra Wijaya',
  'Irwan Setiawan', 'Joko Susilo', 'Kevin Ardiansyah', 'Lukman Hakim',
  'Miftahul Huda', 'Nanda Putra', 'Oki Firmansyah', 'Putra Wibowo',
  'Rama Hidayat', 'Satria Bagus', 'Taufik Ismail', 'Umar Faruq',
  'Vino Bastian', 'Wahyu Hidayat', 'Yoga Pangestu', 'Zaki Mubarok',
  'Aldi Taher', 'Bagas Kara', 'Candra Wijaya', 'Dimas Anggara',
  'Egi Melgiansyah', 'Farhan Abdi', 'Galih Ginanjar', 'Hanif Sjahbandi',
  'Ilham Jaya', 'Jefri Nichol', 'Kiki Farrel', 'Lutfi Agizal',
].join('\n')

const SAMPLE_GKS = ['Rizal GK', 'Surya GK', 'Tegar GK'].join('\n')

export function Step2Positions({
  setup,
  outfieldPlayers,
  gkPlayers,
  assignments,
  onUpdateOutfieldPlayers,
  onUpdateGkPlayers,
  onUpdateAssignments,
  onRenameTeam,
  onBack,
  onNext,
  onNotify,
}: Step2PositionsProps) {
  const [outfieldText, setOutfieldText] = useState('')
  const [gkText, setGkText] = useState('')
  const [layoutMode, setLayoutMode] = useState<'row' | 'grid'>('row')
  const [dragging, setDragging] = useState<DragPayload | null>(null)
  const [dragOverKey, setDragOverKey] = useState<string | null>(null)
  const [selected, setSelected] = useState<DragPayload | null>(null)
  const [editingTeamIdx, setEditingTeamIdx] = useState<number | null>(null)
  const [editingTeamDraft, setEditingTeamDraft] = useState('')
  const [showRenamePanel, setShowRenamePanel] = useState(false)

  // Auto-scroll halaman saat pemain sedang di-drag mendekati tepi atas/bawah layar.
  useEffect(() => {
    if (!dragging) return

    const EDGE_SIZE = 110
    const MAX_SCROLL_SPEED = 12
    let pointerY = window.innerHeight / 2
    let animationFrameId: number | null = null
    let stopped = false

    const handleDragOver = (event: DragEvent) => {
      pointerY = event.clientY
    }

    const autoScroll = () => {
      if (stopped) return

      let scrollSpeed = 0

      if (pointerY < EDGE_SIZE) {
        const distanceIntoEdge = EDGE_SIZE - pointerY
        scrollSpeed = -Math.ceil(
          (distanceIntoEdge / EDGE_SIZE) * MAX_SCROLL_SPEED,
        )
      } else if (pointerY > window.innerHeight - EDGE_SIZE) {
        const distanceIntoEdge = pointerY - (window.innerHeight - EDGE_SIZE)
        scrollSpeed = Math.ceil(
          (distanceIntoEdge / EDGE_SIZE) * MAX_SCROLL_SPEED,
        )
      }

      if (scrollSpeed !== 0) {
        const scrollElement =
          document.scrollingElement ?? document.documentElement
        scrollElement.scrollTop += scrollSpeed
      }

      animationFrameId = window.requestAnimationFrame(autoScroll)
    }

    window.addEventListener('dragover', handleDragOver)
    animationFrameId = window.requestAnimationFrame(autoScroll)

    return () => {
      stopped = true
      window.removeEventListener('dragover', handleDragOver)

      if (animationFrameId !== null) {
        window.cancelAnimationFrame(animationFrameId)
      }
    }
  }, [dragging])

  const positions = useMemo(() => setup.positions.filter((p) => p.count > 0), [setup.positions])
  const slotsPerTeam = getTotalFormationSlots(positions)
  const totalOutfieldSlots = setup.teamCount * slotsPerTeam
  const gkCount = Math.max(0, setup.gkCount)

  const outfieldMap = useMemo(() => {
    const map = new Map<string, PlayerItem>()
    for (const p of outfieldPlayers) map.set(p.id, p)
    return map
  }, [outfieldPlayers])

  const gkMap = useMemo(() => {
    const map = new Map<string, PlayerItem>()
    for (const p of gkPlayers) map.set(p.id, p)
    return map
  }, [gkPlayers])

  // Build list of valid slot keys for quick counting & auto-fill
  const allOutfieldSlotKeys = useMemo(() => {
    const keys: string[] = []
    for (let t = 0; t < setup.teamCount; t++) {
      for (const pos of positions) {
        for (let s = 0; s < pos.count; s++) {
          keys.push(getOutfieldSlotKey(t, pos.id, s))
        }
      }
    }
    return keys
  }, [setup.teamCount, positions])

  const allGkSlotKeys = useMemo(
    () => Array.from({ length: gkCount }, (_, g) => getGkSlotKey(g)),
    [gkCount]
  )

  const assignedOutfieldIds = useMemo(() => {
    const set = new Set<string>()
    for (const key of allOutfieldSlotKeys) {
      const id = assignments[key]
      if (id && outfieldMap.has(id)) set.add(id)
    }
    return set
  }, [allOutfieldSlotKeys, assignments, outfieldMap])

  const assignedGkIds = useMemo(() => {
    const set = new Set<string>()
    for (const key of allGkSlotKeys) {
      const id = assignments[key]
      if (id && gkMap.has(id)) set.add(id)
    }
    return set
  }, [allGkSlotKeys, assignments, gkMap])

  const unassignedOutfield = useMemo(
    () => outfieldPlayers.filter((p) => !assignedOutfieldIds.has(p.id)),
    [outfieldPlayers, assignedOutfieldIds]
  )

  const unassignedGk = useMemo(
    () => gkPlayers.filter((p) => !assignedGkIds.has(p.id)),
    [gkPlayers, assignedGkIds]
  )

  // Add pasted outfield players
  const handleAddOutfield = () => {
    const names = parsePlayerNames(outfieldText)
    if (names.length === 0) {
      onNotify('Masukkan minimal 1 nama pemain terlebih dahulu.')
      return
    }
    const created = createPlayerItems(names, 'outfield')
    onUpdateOutfieldPlayers([...outfieldPlayers, ...created])
    setOutfieldText('')
    onNotify(`${created.length} pemain ditambahkan ke daftar drag & drop.`)
  }

  // Add pasted GK players
  const handleAddGk = () => {
    const names = parsePlayerNames(gkText)
    if (names.length === 0) {
      onNotify('Masukkan minimal 1 nama kiper terlebih dahulu.')
      return
    }
    const created = createPlayerItems(names, 'gk')
    onUpdateGkPlayers([...gkPlayers, ...created])
    setGkText('')
    onNotify(`${created.length} kiper ditambahkan ke daftar drag & drop.`)
  }

  const handleLoadSampleOutfield = () => {
    const lines = SAMPLE_PLAYERS.split('\n').slice(0, totalOutfieldSlots)
    setOutfieldText(lines.join('\n'))
  }

  const handleLoadSampleGk = () => {
    const base = SAMPLE_GKS.split('\n')
    const needed = Math.max(1, gkCount)
    const lines = Array.from({ length: needed }, (_, i) => base[i] ?? `Kiper ${i + 1}`)
    setGkText(lines.join('\n'))
  }

  // Remove a player completely (from pool & slot)
  const removePlayer = (player: PlayerItem) => {
    const nextAssign = { ...assignments }
    for (const [k, v] of Object.entries(nextAssign)) {
      if (v === player.id) delete nextAssign[k]
    }
    onUpdateAssignments(nextAssign)
    if (player.role === 'outfield') {
      onUpdateOutfieldPlayers(outfieldPlayers.filter((p) => p.id !== player.id))
    } else {
      onUpdateGkPlayers(gkPlayers.filter((p) => p.id !== player.id))
    }
    if (selected?.playerId === player.id) setSelected(null)
  }

  // Atomic move / swap logic shared by drag-and-drop and click-to-assign
  const moveToSlot = (payload: DragPayload, targetSlotKey: string) => {
    const targetIsGk = isGkSlotKey(targetSlotKey)
    if ((payload.role === 'gk') !== targetIsGk) {
      onNotify(
        payload.role === 'gk'
          ? 'Kiper (GK) hanya dapat diletakkan pada Tabel Kiper.'
          : 'Pemain outfield hanya dapat diletakkan pada Tabel Tim.'
      )
      return
    }
    if (payload.fromSlotKey === targetSlotKey) return

    const next = { ...assignments }
    const occupantId = next[targetSlotKey] ?? null

    // Clear player from previous slot if any
    if (payload.fromSlotKey) {
      next[payload.fromSlotKey] = occupantId // swap if coming from another slot!
    } else if (occupantId) {
      // Coming from pool onto an occupied slot: previous occupant returns to pool
      delete next[targetSlotKey]
    }

    next[targetSlotKey] = payload.playerId
    onUpdateAssignments(next)
    setSelected(null)
  }

  const returnToPool = (payload: DragPayload) => {
    if (!payload.fromSlotKey) return
    const next = { ...assignments }
    delete next[payload.fromSlotKey]
    onUpdateAssignments(next)
    setSelected(null)
  }

  const unassignSlot = (slotKey: string) => {
    if (!assignments[slotKey]) return
    const next = { ...assignments }
    delete next[slotKey]
    onUpdateAssignments(next)
  }

  // Auto-shuffle unassigned players into empty slots (never touches already assigned!)
  const handleAutoFillOutfield = () => {
    const emptySlots = allOutfieldSlotKeys.filter((k) => !assignments[k] || !outfieldMap.has(assignments[k]!))
    if (emptySlots.length === 0) {
      onNotify('Semua slot tim sudah terisi penuh!')
      return
    }
    if (unassignedOutfield.length === 0) {
      onNotify('Tidak ada pemain tersisa di daftar tunggu.')
      return
    }
    const shuffled = [...unassignedOutfield].sort(() => Math.random() - 0.5)
    const next = { ...assignments }
    const fillCount = Math.min(emptySlots.length, shuffled.length)
    for (let i = 0; i < fillCount; i++) {
      next[emptySlots[i]] = shuffled[i].id
    }
    onUpdateAssignments(next)
    onNotify(`${fillCount} pemain berhasil dibagi acak ke slot kosong.`)
  }

  const handleAutoFillGk = () => {
    const emptySlots = allGkSlotKeys.filter((k) => !assignments[k] || !gkMap.has(assignments[k]!))
    if (emptySlots.length === 0 || unassignedGk.length === 0) {
      onNotify('Tidak ada slot GK kosong atau tidak ada kiper di daftar tunggu.')
      return
    }
    const shuffled = [...unassignedGk].sort(() => Math.random() - 0.5)
    const next = { ...assignments }
    const fillCount = Math.min(emptySlots.length, shuffled.length)
    for (let i = 0; i < fillCount; i++) {
      next[emptySlots[i]] = shuffled[i].id
    }
    onUpdateAssignments(next)
    onNotify(`${fillCount} kiper berhasil dimasukkan ke slot GK kosong.`)
  }

  const handleClearOutfieldSlots = () => {
    const next = { ...assignments }
    for (const key of allOutfieldSlotKeys) delete next[key]
    onUpdateAssignments(next)
    setSelected(null)
    onNotify('Semua slot tim dikosongkan. Pemain kembali ke pool.')
  }

  const handleClearGkSlots = () => {
    const next = { ...assignments }
    for (const key of allGkSlotKeys) delete next[key]
    onUpdateAssignments(next)
    setSelected(null)
    onNotify('Semua slot kiper dikosongkan.')
  }

  const handleClearAllOutfieldPlayers = () => {
    const next = { ...assignments }
    for (const key of allOutfieldSlotKeys) delete next[key]
    onUpdateAssignments(next)
    onUpdateOutfieldPlayers([])
    setSelected(null)
  }

  const handleClearAllGkPlayers = () => {
    const next = { ...assignments }
    for (const key of allGkSlotKeys) delete next[key]
    onUpdateAssignments(next)
    onUpdateGkPlayers([])
    setSelected(null)
  }

  const handleExportImage = () => {
    exportTeamsToLandscapePng({
      setup,
      outfieldPlayers,
      gkPlayers,
      assignments,
    })
    onNotify('Gambar landscape PNG berhasil diunduh!')
  }

  // Drag handlers
  const startDrag = (e: React.DragEvent, payload: DragPayload) => {
    setDragging(payload)
    setSelected(null)
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', JSON.stringify(payload))
  }

  const readPayload = (e: React.DragEvent): DragPayload | null => {
    if (dragging) return dragging
    try {
      const raw = e.dataTransfer.getData('text/plain')
      if (!raw) return null
      return JSON.parse(raw) as DragPayload
    } catch {
      return null
    }
  }

  const endDrag = () => {
    setDragging(null)
    setDragOverKey(null)
  }

  const handleChipClick = (payload: DragPayload) => {
    if (selected && selected.playerId === payload.playerId) {
      setSelected(null)
      return
    }
    if (selected && selected.role === payload.role && payload.fromSlotKey) {
      // Tap another occupied slot while a chip is selected => swap/replace
      moveToSlot(selected, payload.fromSlotKey)
      return
    }
    setSelected(payload)
  }

  const handleEmptySlotClick = (slotKey: string, role: 'outfield' | 'gk') => {
    if (!selected) return
    if (selected.role !== role) {
      onNotify(
        selected.role === 'gk'
          ? 'Pilih slot pada Tabel Kiper untuk menempatkan kiper.'
          : 'Pilih slot pada Tabel Tim untuk menempatkan pemain.'
      )
      return
    }
    moveToSlot(selected, slotKey)
  }

  const selectedPlayer = selected
    ? selected.role === 'outfield'
      ? outfieldMap.get(selected.playerId)
      : gkMap.get(selected.playerId)
    : undefined

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:py-7">
      {/* Top Bar */}
      <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Atur Tim
          </button>
          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">
              Pembagian Posisi — Tim A s/d {getTeamLetter(setup.teamCount - 1)}
            </h1>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500">
              <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-emerald-800">
                Pemain: {assignedOutfieldIds.size}/{totalOutfieldSlots} terisi
              </span>
              {gkCount > 0 && (
                <span className="rounded-md bg-amber-50 px-2 py-0.5 text-amber-800">
                  Kiper: {assignedGkIds.size}/{gkCount} terisi
                </span>
              )}
              <span className="hidden text-slate-400 sm:inline">•</span>
              <span className="hidden text-slate-500 sm:inline">
                Drag &amp; drop atau klik nama lalu klik slot tujuan
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowRenamePanel((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-bold transition ${
              showRenamePanel
                ? 'border-emerald-400 bg-emerald-50 text-emerald-800'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Pencil className="h-3.5 w-3.5" />
            Ubah Nama Tim
          </button>
          <button
            type="button"
            onClick={handleExportImage}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-900 bg-slate-900 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-slate-800"
          >
            <Download className="h-4 w-4" />
            Cetak Gambar Landscape
          </button>
          <button
            type="button"
            onClick={onNext}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm shadow-emerald-700/20 transition hover:bg-emerald-700"
          >
            Lanjut ke Pembagian Jadwal
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Expandable Team Rename Panel */}
      {showRenamePanel && (
        <section className="mb-5 rounded-2xl border border-emerald-200 bg-white p-4 shadow-sm">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                <Pencil className="h-4 w-4 text-emerald-700" />
                Ubah Nama Tim
              </h2>
              <p className="text-[11px] text-slate-500">
                Ganti nama jika tidak memakai abjad. Kosongkan untuk kembali ke default Tim A, B, dst.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowRenamePanel(false)}
              className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-bold text-slate-600 hover:bg-slate-100"
            >
              Selesai
            </button>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
            {Array.from({ length: setup.teamCount }, (_, i) => {
              const pal = getTeamPalette(i)
              const letter = getTeamLetter(i)
              return (
                <label
                  key={i}
                  style={{ borderColor: pal.border, backgroundColor: pal.softBg }}
                  className="flex items-center gap-2 rounded-xl border px-2.5 py-2 focus-within:ring-2 focus-within:ring-emerald-500/30"
                >
                  <span
                    style={{ backgroundColor: pal.headerBg }}
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[10px] font-extrabold text-white"
                  >
                    {getTeamBadgeText(i, setup.teamNames)}
                  </span>
                  <input
                    type="text"
                    maxLength={24}
                    value={setup.teamNames?.[i] ?? ''}
                    onChange={(e) => onRenameTeam(i, e.target.value)}
                    placeholder={`Tim ${letter}`}
                    className="min-w-0 flex-1 bg-transparent text-xs font-bold text-slate-900 placeholder:font-medium placeholder:text-slate-500/70 focus:outline-none"
                  />
                </label>
              )
            })}
          </div>
        </section>
      )}

      {/* Selected player floating indicator (great for mobile tap-to-assign) */}
      {selectedPlayer && (
        <div className="sticky top-[78px] z-20 mb-4 flex items-center justify-between gap-3 rounded-xl border border-emerald-500 bg-emerald-600 px-4 py-2.5 text-white shadow-lg shadow-emerald-900/15">
          <div className="text-xs font-bold sm:text-sm">
            Terpilih: <span className="underline decoration-emerald-200">{selectedPlayer.name}</span>{' '}
            <span className="font-medium text-emerald-100">
              — klik slot {selectedPlayer.role === 'gk' ? 'GK' : 'tim'} untuk menempatkan atau menukar.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSelected(null)}
            className="rounded-lg bg-white/20 px-2.5 py-1 text-xs font-bold hover:bg-white/30"
          >
            Batal
          </button>
        </div>
      )}

      {/* Outfield Player Input + Pool */}
      <section className="mb-5 grid gap-4 lg:grid-cols-12">
        {/* Paste Box */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
              <UserPlus className="h-4 w-4 text-emerald-700" />
              Input List Pemain
            </h2>
            <button
              type="button"
              onClick={handleLoadSampleOutfield}
              className="text-[11px] font-bold text-emerald-700 hover:underline"
            >
              Isi Contoh ({totalOutfieldSlots})
            </button>
          </div>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Paste daftar nama (1 baris per pemain, boleh pakai nomor seperti <code>1. Budi</code>).
          </p>
          <textarea
            rows={4}
            value={outfieldText}
            onChange={(e) => setOutfieldText(e.target.value)}
            placeholder={'1. Andi Pratama\n2. Budi Santoso\n3. Cahyo Nugroho\n...'}
            className="mt-2.5 w-full resize-y rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs font-medium leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleAddOutfield}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-emerald-700"
            >
              <UserPlus className="h-3.5 w-3.5" />
              Submit ke Daftar Pemain
            </button>
            {outfieldPlayers.length > 0 && (
              <button
                type="button"
                onClick={handleClearAllOutfieldPlayers}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Hapus Semua
              </button>
            )}
          </div>
        </div>

        {/* Unassigned Draggable Pool */}
        <div
          onDragOver={(e) => {
            if (dragging?.role === 'outfield') {
              e.preventDefault()
              setDragOverKey('pool-outfield')
            }
          }}
          onDragLeave={() => {
            if (dragOverKey === 'pool-outfield') setDragOverKey(null)
          }}
          onDrop={(e) => {
            e.preventDefault()
            setDragOverKey(null)
            const payload = readPayload(e)
            if (payload && payload.role === 'outfield') returnToPool(payload)
          }}
          className={`flex flex-col rounded-2xl border-2 border-dashed bg-white p-4 shadow-sm transition lg:col-span-7 ${
            dragOverKey === 'pool-outfield'
              ? 'border-emerald-500 bg-emerald-50/70'
              : 'border-slate-200'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                <Users className="h-4 w-4 text-emerald-700" />
                Daftar Pemain Siap Drag ({unassignedOutfield.length} tersisa)
              </h2>
              <p className="text-[11px] text-slate-500">
                Seret nama ke tabel tim di bawah, atau seret kembali ke sini untuk melepas.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={handleAutoFillOutfield}
                disabled={unassignedOutfield.length === 0}
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-800 transition hover:bg-emerald-100 disabled:opacity-40"
              >
                <Shuffle className="h-3 w-3" />
                Acak Slot Kosong
              </button>
              <button
                type="button"
                onClick={handleClearOutfieldSlots}
                disabled={assignedOutfieldIds.size === 0}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-600 transition hover:bg-slate-100 disabled:opacity-40"
              >
                <Eraser className="h-3 w-3" />
                Kosongkan Slot
              </button>
            </div>
          </div>

          <div className="mt-3 flex min-h-[112px] flex-1 flex-wrap content-start gap-2 rounded-xl bg-slate-50/80 p-3">
            {outfieldPlayers.length === 0 ? (
              <div className="flex h-full w-full items-center justify-center py-6 text-center text-xs text-slate-400">
                Belum ada pemain. Paste list pemain di kotak sebelah kiri lalu klik{' '}
                <strong className="mx-1 text-slate-600">Submit</strong>.
              </div>
            ) : unassignedOutfield.length === 0 ? (
              <div className="flex h-full w-full items-center justify-center py-6 text-center text-xs font-semibold text-emerald-700">
                Semua pemain ({outfieldPlayers.length}) sudah ditempatkan di tabel tim!
              </div>
            ) : (
              unassignedOutfield.map((player) => {
                const isSelected = selected?.playerId === player.id
                const isDragging = dragging?.playerId === player.id
                return (
                  <div
                    key={player.id}
                    draggable
                    onDragStart={(e) =>
                      startDrag(e, { playerId: player.id, role: 'outfield', fromSlotKey: null })
                    }
                    onDragEnd={endDrag}
                    onClick={() =>
                      handleChipClick({ playerId: player.id, role: 'outfield', fromSlotKey: null })
                    }
                    className={`group inline-flex cursor-grab select-none items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold shadow-xs transition active:cursor-grabbing ${
                      isSelected
                        ? 'border-emerald-600 bg-emerald-600 text-white ring-2 ring-emerald-400/50'
                        : isDragging
                          ? 'drag-ghost border-emerald-400 bg-emerald-50 text-emerald-900'
                          : 'border-slate-200 bg-white text-slate-800 hover:border-emerald-400 hover:bg-emerald-50'
                    }`}
                  >
                    <GripVertical
                      className={`h-3.5 w-3.5 shrink-0 ${
                        isSelected ? 'text-emerald-200' : 'text-slate-400'
                      }`}
                    />
                    <span>{player.name}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        removePlayer(player)
                      }}
                      className={`ml-0.5 rounded p-0.5 opacity-60 transition hover:opacity-100 ${
                        isSelected ? 'hover:bg-white/20' : 'hover:bg-rose-100 hover:text-rose-700'
                      }`}
                      title="Hapus pemain"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                )
              })
            )}
          </div>
        </div>
      </section>

      {/* Team Tables Header + View Toggle */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-extrabold uppercase tracking-wide text-slate-700">
            Tabel Tim Berdasarkan Abjad ({setup.teamCount} Tim)
          </h2>
          {outfieldPlayers.length > 0 && outfieldPlayers.length !== totalOutfieldSlots && (
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
              {outfieldPlayers.length} pemain vs {totalOutfieldSlots} slot
            </span>
          )}
        </div>
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-0.5 shadow-xs">
          <button
            type="button"
            onClick={() => setLayoutMode('row')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              layoutMode === 'row'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Columns3 className="h-3.5 w-3.5" />
            Berjejer
          </button>
          <button
            type="button"
            onClick={() => setLayoutMode('grid')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              layoutMode === 'grid'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Grid
          </button>
        </div>
      </div>

      {/* Team Tables (Alphabetical A..Z) */}
      <div
        className={
          layoutMode === 'row'
            ? 'pitch-scrollbar flex gap-3 overflow-x-auto pb-4'
            : 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
        }
      >
        {Array.from({ length: setup.teamCount }, (_, teamIdx) => {
          const letter = getTeamLetter(teamIdx)
          const palette = getTeamPalette(teamIdx)
          let filledInTeam = 0
          for (const pos of positions) {
            for (let s = 0; s < pos.count; s++) {
              const pid = assignments[getOutfieldSlotKey(teamIdx, pos.id, s)]
              if (pid && outfieldMap.has(pid)) filledInTeam++
            }
          }

          return (
            <div
              key={teamIdx}
              className={`overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm ${
                layoutMode === 'row'
                  ? setup.teamCount <= 6
                    ? 'min-w-[214px] flex-1'
                    : 'w-[228px] shrink-0'
                  : 'w-full'
              }`}
            >
              {/* Team Header */}
              <div
                style={{ backgroundColor: palette.headerBg }}
                className="flex items-center justify-between gap-2 px-3.5 py-3 text-white"
              >
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/20 text-[11px] font-extrabold">
                    {getTeamBadgeText(teamIdx, setup.teamNames)}
                  </span>
                  <div className="min-w-0 flex-1">
                    {editingTeamIdx === teamIdx ? (
                      <input
                        type="text"
                        autoFocus
                        maxLength={24}
                        value={editingTeamDraft}
                        onChange={(e) => setEditingTeamDraft(e.target.value)}
                        onBlur={() => {
                          onRenameTeam(teamIdx, editingTeamDraft)
                          setEditingTeamIdx(null)
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            onRenameTeam(teamIdx, editingTeamDraft)
                            setEditingTeamIdx(null)
                          } else if (e.key === 'Escape') {
                            setEditingTeamIdx(null)
                          }
                        }}
                        placeholder={`Tim ${letter}`}
                        className="w-full rounded-md bg-white/20 px-1.5 py-0.5 text-xs font-extrabold text-white placeholder:text-white/60 focus:bg-white/30 focus:outline-none"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTeamIdx(teamIdx)
                          setEditingTeamDraft(setup.teamNames?.[teamIdx] ?? '')
                        }}
                        title="Klik untuk ubah nama tim"
                        className="group flex max-w-full items-center gap-1 text-left"
                      >
                        <span className="truncate text-sm font-extrabold tracking-tight">
                          {getTeamDisplayName(teamIdx, setup.teamNames)}
                        </span>
                        <Pencil className="h-3 w-3 shrink-0 opacity-50 transition group-hover:opacity-100" />
                      </button>
                    )}
                    <div className="text-[10px] font-medium text-white/75">
                      Klik nama untuk ubah
                    </div>
                  </div>
                </div>
                <span className="shrink-0 rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-bold">
                  {filledInTeam}/{slotsPerTeam}
                </span>
              </div>

              {/* Positions Top to Bottom */}
              <div className="space-y-3 p-3">
                {positions.map((pos) => (
                  <div key={pos.id}>
                    <div
                      style={{ backgroundColor: palette.softBg, color: palette.headerBg }}
                      className="mb-1.5 flex items-center justify-between rounded-lg px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wide"
                    >
                      <span>{pos.name}</span>
                      <span className="font-semibold opacity-70">{pos.count}</span>
                    </div>

                    <div className="space-y-1.5">
                      {Array.from({ length: pos.count }, (_, slotIdx) => {
                        const slotKey = getOutfieldSlotKey(teamIdx, pos.id, slotIdx)
                        const assignedId = assignments[slotKey]
                        const player = assignedId ? outfieldMap.get(assignedId) : undefined
                        const isOver = dragOverKey === slotKey
                        const isSelected = player && selected?.playerId === player.id

                        return (
                          <div
                            key={slotKey}
                            onDragOver={(e) => {
                              if (dragging?.role === 'outfield') {
                                e.preventDefault()
                                setDragOverKey(slotKey)
                              }
                            }}
                            onDragLeave={() => {
                              if (dragOverKey === slotKey) setDragOverKey(null)
                            }}
                            onDrop={(e) => {
                              e.preventDefault()
                              setDragOverKey(null)
                              const payload = readPayload(e)
                              if (payload) moveToSlot(payload, slotKey)
                            }}
                            onClick={() => {
                              if (!player) handleEmptySlotClick(slotKey, 'outfield')
                            }}
                            className={`flex min-h-[40px] items-center gap-2 rounded-xl border px-2 py-1.5 transition ${
                              isOver
                                ? 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-400/40'
                                : player
                                  ? isSelected
                                    ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                                    : 'border-slate-200 bg-white hover:border-slate-300'
                                  : selected?.role === 'outfield'
                                    ? 'cursor-pointer border-dashed border-emerald-400 bg-emerald-50/40 hover:bg-emerald-50'
                                    : 'border-dashed border-slate-200 bg-slate-50/70'
                            }`}
                          >
                            <span
                              style={
                                player && !isSelected
                                  ? { backgroundColor: palette.badgeBg, color: palette.badgeText }
                                  : undefined
                              }
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[10px] font-extrabold ${
                                isSelected
                                  ? 'bg-white/20 text-white'
                                  : !player
                                    ? 'bg-slate-200/80 text-slate-500'
                                    : ''
                              }`}
                            >
                              {slotIdx + 1}
                            </span>

                            {player ? (
                              <div
                                draggable
                                onDragStart={(e) =>
                                  startDrag(e, {
                                    playerId: player.id,
                                    role: 'outfield',
                                    fromSlotKey: slotKey,
                                  })
                                }
                                onDragEnd={endDrag}
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleChipClick({
                                    playerId: player.id,
                                    role: 'outfield',
                                    fromSlotKey: slotKey,
                                  })
                                }}
                                className="flex min-w-0 flex-1 cursor-grab items-center justify-between gap-1 active:cursor-grabbing"
                              >
                                <span
                                  className={`truncate text-xs font-bold ${
                                    isSelected ? 'text-white' : 'text-slate-900'
                                  }`}
                                >
                                  {player.name}
                                </span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    unassignSlot(slotKey)
                                  }}
                                  className={`shrink-0 rounded p-0.5 transition ${
                                    isSelected
                                      ? 'text-white/80 hover:bg-white/20 hover:text-white'
                                      : 'text-slate-400 hover:bg-rose-50 hover:text-rose-600'
                                  }`}
                                  title="Kembalikan ke daftar pemain"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            ) : (
                              <span className="text-[11px] font-medium text-slate-400">
                                {selected?.role === 'outfield' ? 'Klik untuk taruh' : 'Drop pemain...'}
                              </span>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )
        })}
      </div>

      {/* Separate Goalkeeper (GK) Section */}
      <section className="mt-7 overflow-hidden rounded-2xl border-2 border-amber-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-amber-800 to-amber-600 px-5 py-3.5 text-white">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/20">
              <Hand className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-extrabold tracking-wide">
                TABEL KIPER (GK) — TERPISAH DARI TIM
              </h2>
              <p className="text-[11px] text-amber-100">
                Nama kiper dikelola &amp; di-drag khusus ke slot GK di bawah ini
              </p>
            </div>
          </div>
          <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold">
            {assignedGkIds.size}/{gkCount} GK Terisi
          </span>
        </div>

        <div className="grid gap-5 p-5 lg:grid-cols-12">
          {/* GK Paste Box */}
          <div className="lg:col-span-4">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-amber-950">Input Nama Kiper (GK)</label>
              <button
                type="button"
                onClick={handleLoadSampleGk}
                className="text-[11px] font-bold text-amber-700 hover:underline"
              >
                Isi Contoh
              </button>
            </div>
            <textarea
              rows={3}
              value={gkText}
              onChange={(e) => setGkText(e.target.value)}
              placeholder={'Rizal\nSurya\nTegar'}
              className="mt-2 w-full resize-y rounded-xl border border-amber-200 bg-amber-50/40 p-3 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
            />
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleAddGk}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-amber-700"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Submit Kiper
              </button>
              {gkPlayers.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearAllGkPlayers}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Hapus
                </button>
              )}
            </div>
          </div>

          {/* GK Draggable Pool */}
          <div
            onDragOver={(e) => {
              if (dragging?.role === 'gk') {
                e.preventDefault()
                setDragOverKey('pool-gk')
              }
            }}
            onDragLeave={() => {
              if (dragOverKey === 'pool-gk') setDragOverKey(null)
            }}
            onDrop={(e) => {
              e.preventDefault()
              setDragOverKey(null)
              const payload = readPayload(e)
              if (payload && payload.role === 'gk') returnToPool(payload)
            }}
            className={`rounded-xl border-2 border-dashed p-3.5 transition lg:col-span-3 ${
              dragOverKey === 'pool-gk'
                ? 'border-amber-500 bg-amber-50'
                : 'border-amber-200 bg-amber-50/30'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-amber-950">
                Pool Kiper ({unassignedGk.length})
              </span>
              <button
                type="button"
                onClick={handleAutoFillGk}
                disabled={unassignedGk.length === 0 || gkCount === 0}
                className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-1 text-[10px] font-bold text-amber-900 hover:bg-amber-200 disabled:opacity-40"
              >
                <Shuffle className="h-3 w-3" />
                Acak
              </button>
            </div>
            <div className="mt-2.5 flex min-h-[76px] flex-wrap content-start gap-1.5">
              {gkPlayers.length === 0 ? (
                <p className="py-4 text-[11px] text-amber-800/60">Belum ada nama kiper.</p>
              ) : unassignedGk.length === 0 ? (
                <p className="py-4 text-[11px] font-semibold text-amber-800">
                  Semua kiper sudah di tabel GK.
                </p>
              ) : (
                unassignedGk.map((gk) => {
                  const isSelected = selected?.playerId === gk.id
                  return (
                    <div
                      key={gk.id}
                      draggable
                      onDragStart={(e) =>
                        startDrag(e, { playerId: gk.id, role: 'gk', fromSlotKey: null })
                      }
                      onDragEnd={endDrag}
                      onClick={() =>
                        handleChipClick({ playerId: gk.id, role: 'gk', fromSlotKey: null })
                      }
                      className={`inline-flex cursor-grab select-none items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition active:cursor-grabbing ${
                        isSelected
                          ? 'border-amber-600 bg-amber-600 text-white'
                          : 'border-amber-300 bg-white text-amber-950 hover:bg-amber-100'
                      }`}
                    >
                      <GripVertical className="h-3 w-3 opacity-60" />
                      <span>{gk.name}</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          removePlayer(gk)
                        }}
                        className="rounded p-0.5 opacity-60 hover:opacity-100"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  )
                })
              )}
            </div>
          </div>

          {/* GK Slots Table */}
          <div className="lg:col-span-5">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-bold text-amber-950">
                Tabel Posisi Kiper ({gkCount} Slot)
              </span>
              {assignedGkIds.size > 0 && (
                <button
                  type="button"
                  onClick={handleClearGkSlots}
                  className="text-[11px] font-bold text-amber-800 hover:underline"
                >
                  Kosongkan Slot
                </button>
              )}
            </div>
            {gkCount === 0 ? (
              <div className="rounded-xl border border-dashed border-amber-200 bg-amber-50/40 p-4 text-center text-xs text-amber-800">
                Jumlah kiper di Langkah 1 adalah 0. Kembali ke Langkah 1 jika ingin menambahkan slot GK.
              </div>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {Array.from({ length: gkCount }, (_, gIdx) => {
                  const slotKey = getGkSlotKey(gIdx)
                  const pid = assignments[slotKey]
                  const gk = pid ? gkMap.get(pid) : undefined
                  const isOver = dragOverKey === slotKey
                  const isSelected = gk && selected?.playerId === gk.id

                  return (
                    <div
                      key={slotKey}
                      onDragOver={(e) => {
                        if (dragging?.role === 'gk') {
                          e.preventDefault()
                          setDragOverKey(slotKey)
                        }
                      }}
                      onDragLeave={() => {
                        if (dragOverKey === slotKey) setDragOverKey(null)
                      }}
                      onDrop={(e) => {
                        e.preventDefault()
                        setDragOverKey(null)
                        const payload = readPayload(e)
                        if (payload) moveToSlot(payload, slotKey)
                      }}
                      onClick={() => {
                        if (!gk) handleEmptySlotClick(slotKey, 'gk')
                      }}
                      className={`flex min-h-[46px] items-center gap-2.5 rounded-xl border px-3 py-2 transition ${
                        isOver
                          ? 'border-amber-500 bg-amber-100 ring-2 ring-amber-400/40'
                          : gk
                            ? isSelected
                              ? 'border-amber-600 bg-amber-600 text-white'
                              : 'border-amber-300 bg-amber-50'
                            : selected?.role === 'gk'
                              ? 'cursor-pointer border-dashed border-amber-400 bg-amber-50/60 hover:bg-amber-100/70'
                              : 'border-dashed border-amber-200 bg-slate-50'
                      }`}
                    >
                      <span
                        className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] font-extrabold ${
                          isSelected
                            ? 'bg-white/25 text-white'
                            : gk
                              ? 'bg-amber-500 text-white'
                              : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        GK {gIdx + 1}
                      </span>

                      {gk ? (
                        <div
                          draggable
                          onDragStart={(e) =>
                            startDrag(e, { playerId: gk.id, role: 'gk', fromSlotKey: slotKey })
                          }
                          onDragEnd={endDrag}
                          onClick={(e) => {
                            e.stopPropagation()
                            handleChipClick({ playerId: gk.id, role: 'gk', fromSlotKey: slotKey })
                          }}
                          className="flex min-w-0 flex-1 cursor-grab items-center justify-between gap-1 active:cursor-grabbing"
                        >
                          <span
                            className={`truncate text-xs font-bold ${
                              isSelected ? 'text-white' : 'text-amber-950'
                            }`}
                          >
                            {gk.name}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              unassignSlot(slotKey)
                            }}
                            className={`shrink-0 rounded p-0.5 ${
                              isSelected ? 'text-white/80 hover:bg-white/20' : 'text-amber-700 hover:bg-amber-200'
                            }`}
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] font-medium text-slate-400">
                          {selected?.role === 'gk' ? 'Klik untuk taruh GK' : 'Drop kiper...'}
                        </span>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
