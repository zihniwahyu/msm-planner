import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Hand,
  Minus,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react'
import type { PositionConfig, TeamSetupConfig } from '../types'
import {
  POSITION_PRESETS,
  getTeamBadgeText,
  getTeamDisplayName,
  getTeamLetter,
  getTeamPalette,
  getTotalFormationSlots,
} from '../utils/constants'

interface Step1SetupProps {
  setup: TeamSetupConfig
  hasExistingAssignments: boolean
  onChangeSetup: (next: TeamSetupConfig) => void
  onGenerate: () => void
}

export function Step1Setup({
  setup,
  hasExistingAssignments,
  onChangeSetup,
  onGenerate,
}: Step1SetupProps) {
  const totalSlotsPerTeam = getTotalFormationSlots(setup.positions)
  const totalOutfieldNeeded = setup.teamCount * totalSlotsPerTeam
  const isMismatch = totalSlotsPerTeam !== setup.playersPerTeam
  const validPositions = setup.positions.filter((p) => p.name.trim() && p.count > 0)
  const canGenerate =
    setup.teamCount >= 2 &&
    setup.teamCount <= 26 &&
    validPositions.length > 0 &&
    totalSlotsPerTeam > 0

  const updateField = <K extends keyof TeamSetupConfig>(key: K, value: TeamSetupConfig[K]) => {
    onChangeSetup({ ...setup, [key]: value })
  }

  const updatePosition = (id: string, patch: Partial<PositionConfig>) => {
    onChangeSetup({
      ...setup,
      positions: setup.positions.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    })
  }

  const addPosition = () => {
    const newId = `pos-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`
    onChangeSetup({
      ...setup,
      positions: [...setup.positions, { id: newId, name: 'MF', count: 1 }],
    })
  }

  const removePosition = (id: string) => {
    if (setup.positions.length <= 1) return
    onChangeSetup({
      ...setup,
      positions: setup.positions.filter((p) => p.id !== id),
    })
  }

  const movePosition = (idx: number, dir: -1 | 1) => {
    const target = idx + dir
    if (target < 0 || target >= setup.positions.length) return
    const copy = [...setup.positions]
    ;[copy[idx], copy[target]] = [copy[target], copy[idx]]
    onChangeSetup({ ...setup, positions: copy })
  }

  const applyPreset = (presetIndex: number) => {
    const preset = POSITION_PRESETS[presetIndex]
    const nextPositions: PositionConfig[] = preset.positions.map((p, idx) => ({
      id: `pos-${presetIndex}-${idx}-${Date.now().toString(36)}`,
      name: p.name,
      count: p.count,
    }))
    const total = nextPositions.reduce((s, p) => s + p.count, 0)
    onChangeSetup({
      ...setup,
      positions: nextPositions,
      playersPerTeam: total,
    })
  }

  const syncPlayersPerTeam = () => {
    updateField('playersPerTeam', totalSlotsPerTeam)
  }

  const clampNum = (val: string, min: number, max: number) => {
    const n = parseInt(val, 10)
    if (Number.isNaN(n)) return min
    return Math.min(max, Math.max(min, n))
  }

  return (
    <div className="mx-auto max-w-[1320px] px-4 py-6 sm:px-6 lg:py-8">
      {/* Intro Heading */}
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
            Langkah 1 dari 3
          </span>
          <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Atur Jumlah Tim, Formasi Posisi &amp; Kiper
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">
            Tentukan berapa tim berdasarkan abjad (Tim A, B, C, dst.), jumlah pemain serta susunan
            posisi tiap tim. Slot kiper (GK) diatur terpisah dari tabel pemain.
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Form Column */}
        <div className="space-y-5 lg:col-span-7">
          {/* Optional Event Info */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-bold text-slate-900">Info Sesi (opsional untuk hasil gambar)</h2>
            <div className="mt-3.5 grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-slate-600">
                  Judul Pertandingan
                </span>
                <input
                  type="text"
                  value={setup.eventTitle}
                  onChange={(e) => updateField('eventTitle', e.target.value)}
                  placeholder="cth: Mini Soccer Jumat Malam"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-slate-600">
                  Tanggal / Venue
                </span>
                <input
                  type="text"
                  value={setup.eventSubtitle}
                  onChange={(e) => updateField('eventSubtitle', e.target.value)}
                  placeholder="cth: Jumat, 2 Jan • Lapangan A"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </label>
            </div>
          </section>

          {/* Core Counts */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-emerald-700" />
              <h2 className="text-sm font-bold text-slate-900">Jumlah Tim &amp; Pemain</h2>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              {/* Team Count */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
                <label className="block text-xs font-bold text-slate-700">Jumlah Tim</label>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Tim A s/d Tim {getTeamLetter(Math.max(0, setup.teamCount - 1))}
                </p>
                <div className="mt-2.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => updateField('teamCount', Math.max(2, setup.teamCount - 1))}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:bg-emerald-50 hover:text-emerald-700"
                    aria-label="Kurangi jumlah tim"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <input
                    type="number"
                    min={2}
                    max={26}
                    value={setup.teamCount}
                    onChange={(e) => updateField('teamCount', clampNum(e.target.value, 2, 26))}
                    className="h-9 w-full rounded-lg border border-slate-200 bg-white text-center text-base font-extrabold text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                  <button
                    type="button"
                    onClick={() => updateField('teamCount', Math.min(26, setup.teamCount + 1))}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:bg-emerald-50 hover:text-emerald-700"
                    aria-label="Tambah jumlah tim"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Players per Team */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
                <label className="block text-xs font-bold text-slate-700">Pemain per Tim</label>
                <p className="mt-0.5 text-[11px] text-slate-500">Tanpa kiper (outfield)</p>
                <div className="mt-2.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => updateField('playersPerTeam', Math.max(1, setup.playersPerTeam - 1))}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:bg-emerald-50 hover:text-emerald-700"
                    aria-label="Kurangi pemain per tim"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={setup.playersPerTeam}
                    onChange={(e) => updateField('playersPerTeam', clampNum(e.target.value, 1, 20))}
                    className="h-9 w-full rounded-lg border border-slate-200 bg-white text-center text-base font-extrabold text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                  <button
                    type="button"
                    onClick={() => updateField('playersPerTeam', Math.min(20, setup.playersPerTeam + 1))}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:bg-emerald-50 hover:text-emerald-700"
                    aria-label="Tambah pemain per tim"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Separate GK Count */}
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5">
                <label className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                  <Hand className="h-3.5 w-3.5 text-amber-600" />
                  Jumlah Kiper (GK)
                </label>
                <p className="mt-0.5 text-[11px] text-amber-800/80">Tabel terpisah dari tim</p>
                <div className="mt-2.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => updateField('gkCount', Math.max(0, setup.gkCount - 1))}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-amber-200 bg-white text-amber-800 transition hover:bg-amber-100"
                    aria-label="Kurangi jumlah kiper"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={setup.gkCount}
                    onChange={(e) => updateField('gkCount', clampNum(e.target.value, 0, 20))}
                    className="h-9 w-full rounded-lg border border-amber-200 bg-white text-center text-base font-extrabold text-amber-950 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                  />
                  <button
                    type="button"
                    onClick={() => updateField('gkCount', Math.min(20, setup.gkCount + 1))}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-amber-200 bg-white text-amber-800 transition hover:bg-amber-100"
                    aria-label="Tambah jumlah kiper"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Custom Team Names (Clear Dedicated Section) */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Pencil className="h-4 w-4 text-emerald-700" />
                <h2 className="text-sm font-bold text-slate-900">
                  Ubah Nama Tim <span className="font-medium text-slate-500">(opsional)</span>
                </h2>
              </div>
              <span className="text-[11px] font-medium text-slate-500">
                Kosongkan jika ingin memakai Tim A, Tim B, dst.
              </span>
            </div>
            <div className="mt-3.5 grid gap-2.5 sm:grid-cols-2 md:grid-cols-3">
              {Array.from({ length: setup.teamCount }, (_, i) => {
                const pal = getTeamPalette(i)
                const letter = getTeamLetter(i)
                const badge = getTeamBadgeText(i, setup.teamNames)
                return (
                  <label
                    key={i}
                    className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-2.5 py-2 transition focus-within:border-emerald-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-emerald-500/20"
                  >
                    <span
                      style={{ backgroundColor: pal.headerBg }}
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[11px] font-extrabold text-white"
                    >
                      {badge}
                    </span>
                    <input
                      type="text"
                      maxLength={24}
                      value={setup.teamNames?.[i] ?? ''}
                      onChange={(e) => {
                        const nextNames = { ...(setup.teamNames ?? {}) }
                        if (e.target.value.trim() === '') {
                          delete nextNames[i]
                        } else {
                          nextNames[i] = e.target.value
                        }
                        onChangeSetup({ ...setup, teamNames: nextNames })
                      }}
                      placeholder={`Tim ${letter} (cth: Garuda FC)`}
                      className="min-w-0 flex-1 bg-transparent text-xs font-bold text-slate-900 placeholder:font-medium placeholder:text-slate-400 focus:outline-none"
                    />
                  </label>
                )
              })}
            </div>
          </section>

          {/* Position Formation Builder */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Pembagian Posisi per Tim</h2>
                <p className="text-xs text-slate-500">
                  Urutan di bawah ini tampil dari atas ke bawah pada setiap tabel tim.
                </p>
              </div>
              <button
                type="button"
                onClick={addPosition}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah Posisi
              </button>
            </div>

            {/* Presets */}
            <div className="mt-3.5 flex flex-wrap gap-2">
              {POSITION_PRESETS.map((preset, idx) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => applyPreset(idx)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-left transition hover:border-emerald-300 hover:bg-emerald-50/70"
                >
                  <div className="text-[11px] font-bold text-slate-800">{preset.label}</div>
                  <div className="text-[10px] font-medium text-slate-500">{preset.description}</div>
                </button>
              ))}
            </div>

            {/* Position rows */}
            <div className="mt-4 space-y-2.5">
              {setup.positions.map((pos, idx) => (
                <div
                  key={pos.id}
                  className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/50 p-2.5"
                >
                  <div className="flex flex-col gap-0.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => movePosition(idx, -1)}
                      className="rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 disabled:opacity-30"
                      title="Naikkan urutan"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === setup.positions.length - 1}
                      onClick={() => movePosition(idx, 1)}
                      className="rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 disabled:opacity-30"
                      title="Turunkan urutan"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                  </div>

                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-xs font-extrabold text-emerald-800">
                    {idx + 1}
                  </span>

                  <input
                    type="text"
                    value={pos.name}
                    onChange={(e) => updatePosition(pos.id, { name: e.target.value })}
                    placeholder="Nama posisi (cth: CB)"
                    className="h-9 min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-sm font-bold text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => updatePosition(pos.id, { count: Math.max(0, pos.count - 1) })}
                      className="flex h-9 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-emerald-50"
                      aria-label={`Kurangi slot ${pos.name}`}
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <input
                      type="number"
                      min={0}
                      max={10}
                      value={pos.count}
                      onChange={(e) => updatePosition(pos.id, { count: clampNum(e.target.value, 0, 10) })}
                      className="h-9 w-12 rounded-lg border border-slate-200 bg-white text-center text-sm font-extrabold text-slate-900 focus:border-emerald-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => updatePosition(pos.id, { count: Math.min(10, pos.count + 1) })}
                      className="flex h-9 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-emerald-50"
                      aria-label={`Tambah slot ${pos.name}`}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={setup.positions.length <= 1}
                    onClick={() => removePosition(pos.id)}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
                    title="Hapus posisi"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>

            {/* Mismatch Warning */}
            {isMismatch && (
              <div className="mt-4 flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <span>
                    Total slot posisi adalah <strong>{totalSlotsPerTeam}</strong>, sedangkan input
                    Pemain per Tim adalah <strong>{setup.playersPerTeam}</strong>. Tabel di Langkah 2
                    akan mengikuti total slot posisi ({totalSlotsPerTeam} pemain/tim).
                  </span>
                </div>
                <button
                  type="button"
                  onClick={syncPlayersPerTeam}
                  className="shrink-0 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-amber-700"
                >
                  Samakan jadi {totalSlotsPerTeam}
                </button>
              </div>
            )}
          </section>
        </div>

        {/* Right Live Summary & Generate */}
        <div className="lg:col-span-5">
          <div className="sticky top-[88px] space-y-4">
            <div className="overflow-hidden rounded-2xl border border-emerald-900/15 bg-white shadow-sm">
              <div className="bg-gradient-to-br from-[#063822] via-[#0A4E31] to-emerald-700 p-5 text-white">
                <div className="flex items-center gap-2 text-emerald-200">
                  <Sparkles className="h-4 w-4" />
                  <span className="text-xs font-bold uppercase tracking-wider">Ringkasan Hasil Generate</span>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2.5">
                  <div className="rounded-xl bg-white/10 p-3 text-center backdrop-blur-sm">
                    <div className="text-2xl font-extrabold">{setup.teamCount}</div>
                    <div className="text-[11px] font-semibold text-emerald-100">Tim (A–{getTeamLetter(setup.teamCount - 1)})</div>
                  </div>
                  <div className="rounded-xl bg-white/10 p-3 text-center backdrop-blur-sm">
                    <div className="text-2xl font-extrabold">{totalOutfieldNeeded}</div>
                    <div className="text-[11px] font-semibold text-emerald-100">Slot Pemain</div>
                  </div>
                  <div className="rounded-xl bg-amber-400/20 p-3 text-center ring-1 ring-amber-300/40 backdrop-blur-sm">
                    <div className="text-2xl font-extrabold text-amber-200">{setup.gkCount}</div>
                    <div className="text-[11px] font-semibold text-amber-100">Slot Kiper</div>
                  </div>
                </div>
              </div>

              <div className="p-5">
                {/* Preview Team Badges */}
                <div>
                  <div className="text-xs font-bold uppercase tracking-wide text-slate-500">
                    Tim yang akan dibuat
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {Array.from({ length: setup.teamCount }, (_, i) => {
                      const pal = getTeamPalette(i)
                      return (
                        <span
                          key={i}
                          style={{ backgroundColor: pal.badgeBg, color: pal.headerBg, borderColor: pal.border }}
                          className="rounded-lg border px-2.5 py-1 text-xs font-extrabold"
                        >
                          {getTeamDisplayName(i, setup.teamNames)}
                        </span>
                      )
                    })}
                  </div>
                </div>

                {/* Preview Single Team Table Structure */}
                <div className="mt-5">
                  <div className="text-xs font-bold uppercase tracking-wide text-slate-500">
                    Contoh Struktur 1 Tabel Tim (Atas → Bawah)
                  </div>
                  <div className="mt-2.5 overflow-hidden rounded-xl border border-slate-200">
                    <div className="flex items-center justify-between bg-emerald-800 px-3.5 py-2 text-xs font-extrabold text-white">
                      <span>TIM A</span>
                      <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px]">
                        {totalSlotsPerTeam} Pemain
                      </span>
                    </div>
                    <div className="divide-y divide-slate-100 bg-white">
                      {validPositions.length === 0 ? (
                        <div className="p-4 text-center text-xs text-slate-400">
                          Tambahkan minimal 1 posisi dengan jumlah &gt; 0
                        </div>
                      ) : (
                        validPositions.map((pos) => (
                          <div key={pos.id} className="flex items-center justify-between px-3.5 py-2">
                            <span className="text-xs font-extrabold text-slate-800">{pos.name}</span>
                            <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                              {pos.count} slot
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>

                {setup.gkCount > 0 && (
                  <div className="mt-3 flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5">
                    <span className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                      <Hand className="h-3.5 w-3.5 text-amber-600" />
                      Tabel Kiper (GK) Terpisah
                    </span>
                    <span className="rounded-md bg-amber-200/70 px-2 py-0.5 text-[11px] font-bold text-amber-950">
                      {setup.gkCount} slot GK
                    </span>
                  </div>
                )}

                {hasExistingAssignments && (
                  <p className="mt-4 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-[11px] font-medium text-sky-900">
                    Catatan: Anda sudah memiliki susunan pemain di Langkah 2. Mengklik generate ulang
                    akan memperbarui struktur slot; pemain yang sudah masuk ke slot yang sama tetap
                    dipertahankan bila masih muat.
                  </p>
                )}

                <button
                  type="button"
                  disabled={!canGenerate}
                  onClick={onGenerate}
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3.5 text-sm font-extrabold text-white shadow-md shadow-emerald-700/25 transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
                >
                  Generate Tim &amp; Lanjut ke Pembagian Posisi
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
