import { useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Copy,
  Download,
  Pencil,
  RefreshCw,
  ShieldCheck,
  Shuffle,
} from 'lucide-react'
import type { ScheduleConfig, ScheduleSummary } from '../types'
import { getTeamDisplayName, getTeamLetter, getTeamPalette } from '../utils/constants'
import { exportScheduleToLandscapePng } from '../utils/exportImage'
import {
  computeScheduleSummary,
  formatScheduleAsWhatsApp,
  generateFairSchedule,
  groupMatchesBySession,
  validateScheduleConfig,
} from '../utils/scheduler'

interface Step3ScheduleProps {
  eventTitle: string
  eventSubtitle: string
  teamNames?: Record<number, string>
  scheduleConfig: ScheduleConfig
  schedule: ScheduleSummary | null
  onRenameTeam: (teamIndex: number, name: string) => void
  onChangeConfig: (next: ScheduleConfig) => void
  onChangeSchedule: (next: ScheduleSummary | null) => void
  onBack: () => void
  onOpenTactics: () => void
  onNotify: (msg: string) => void
}

export function Step3Schedule({
  eventTitle,
  eventSubtitle,
  teamNames,
  scheduleConfig,
  schedule,
  onRenameTeam,
  onChangeConfig,
  onChangeSchedule,
  onBack,
  onOpenTactics,
  onNotify,
}: Step3ScheduleProps) {
  const [swapIdx, setSwapIdx] = useState<number | null>(null)
  const [showRenamePanel, setShowRenamePanel] = useState(false)
  const validationError = validateScheduleConfig(
    scheduleConfig.teamCount,
    scheduleConfig.matchesPerTeam
  )

  const handleGenerate = () => {
    if (validationError) return
    const next = generateFairSchedule(scheduleConfig)
    onChangeSchedule(next)
    setSwapIdx(null)
    onNotify(
      `Jadwal ${next.totalMatches} pertandingan diacak adil (jeda terlama ${next.overallMaxGap} laga).`
    )
  }

  const updateConfig = <K extends keyof ScheduleConfig>(key: K, val: ScheduleConfig[K]) => {
    const nextConfig = { ...scheduleConfig, [key]: val }
    onChangeConfig(nextConfig)

    // If only time settings changed and schedule already exists, recompute live!
    if (
      schedule &&
      (key === 'startTime' ||
        key === 'matchDurationMinutes' ||
        key === 'breakMinutes' ||
        key === 'useTimeLabels')
    ) {
      const order = schedule.matches.map((m) => [m.homeTeamIndex, m.awayTeamIndex] as [number, number])
      onChangeSchedule(computeScheduleSummary(order, nextConfig))
    }
  }

  const handleSwapMatch = (idx: number) => {
    if (!schedule) return
    if (swapIdx === null) {
      setSwapIdx(idx)
      return
    }
    if (swapIdx === idx) {
      setSwapIdx(null)
      return
    }
    const order = schedule.matches.map((m) => [m.homeTeamIndex, m.awayTeamIndex] as [number, number])
    const temp = order[swapIdx]
    order[swapIdx] = order[idx]
    order[idx] = temp
    const recomputed = computeScheduleSummary(order, scheduleConfig)
    onChangeSchedule(recomputed)
    onNotify(`Urutan Match #${swapIdx + 1} dan #${idx + 1} berhasil ditukar.`)
    setSwapIdx(null)
  }

  const handleCopyWhatsApp = async () => {
    if (!schedule) return
    const text = formatScheduleAsWhatsApp(schedule, eventTitle, eventSubtitle, teamNames)
    try {
      await navigator.clipboard.writeText(text)
      onNotify('Jadwal format WhatsApp disalin ke clipboard!')
    } catch {
      onNotify('Gagal menyalin otomatis. Silakan salin manual.')
    }
  }

  const handleExportPng = () => {
    if (!schedule) return
    exportScheduleToLandscapePng({
      summary: schedule,
      title: eventTitle || 'Mini Soccer Fun Match',
      subtitle:
        eventSubtitle ||
        `${scheduleConfig.teamCount} Tim • ${scheduleConfig.matchesPerTeam} Match per Tim`,
      teamCount: scheduleConfig.teamCount,
      matchesPerTeam: scheduleConfig.matchesPerTeam,
      teamNames,
    })
    onNotify('Gambar jadwal landscape berhasil diunduh!')
  }

  const suggestEvenMatch =
    scheduleConfig.matchesPerTeam % 2 === 1 ? scheduleConfig.matchesPerTeam + 1 : null

  return (
    <div className="mx-auto max-w-[1320px] px-4 py-6 sm:px-6 lg:py-8">
      {/* Header */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
            Langkah 3 dari 3
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Pembagian Jadwal Tanding Adil
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">
            Algoritma otomatis mengacak urutan pertandingan dengan menekan <strong>jeda tunggu
            terlama</strong> dan menghindari main beruntun supaya tidak ada tim yang menunggu terlalu
            lama.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-xs transition hover:bg-slate-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali ke Posisi
          </button>
          <button
            type="button"
            onClick={onOpenTactics}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 shadow-xs transition hover:bg-emerald-100"
          >
            Papan Strategi (Opsional)
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Config Card */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
        <div className="grid gap-4 md:grid-cols-12 md:items-end">
          <div className="md:col-span-3">
            <label className="mb-1.5 block text-xs font-bold text-slate-700">Jumlah Tim</label>
            <input
              type="number"
              min={2}
              max={26}
              value={scheduleConfig.teamCount}
              onChange={(e) => {
                const n = parseInt(e.target.value, 10)
                updateConfig('teamCount', Number.isNaN(n) ? 2 : Math.min(26, Math.max(2, n)))
              }}
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-base font-extrabold text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Tim A s/d Tim {getTeamLetter(scheduleConfig.teamCount - 1)}
            </p>
          </div>

          <div className="md:col-span-4">
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              Jatah Main per Tim
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                max={30}
                value={scheduleConfig.matchesPerTeam}
                onChange={(e) => {
                  const n = parseInt(e.target.value, 10)
                  updateConfig('matchesPerTeam', Number.isNaN(n) ? 1 : Math.min(30, Math.max(1, n)))
                }}
                className="h-11 w-24 rounded-xl border border-slate-200 bg-slate-50 px-3 text-center text-base font-extrabold text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
              <div className="flex flex-wrap gap-1.5">
                {[2, 3, 4, 5, 6].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => updateConfig('matchesPerTeam', preset)}
                    className={`rounded-lg border px-2.5 py-2 text-xs font-bold transition ${
                      scheduleConfig.matchesPerTeam === preset
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:bg-emerald-50'
                    }`}
                  >
                    {preset}×
                  </button>
                ))}
              </div>
            </div>
            <p className="mt-1 text-[11px] text-slate-500">
              Total:{' '}
              {validationError
                ? '—'
                : `${(scheduleConfig.teamCount * scheduleConfig.matchesPerTeam) / 2} laga (${scheduleConfig.matchesPerTeam} sesi)`}
            </p>
          </div>

          <div className="md:col-span-5">
            <button
              type="button"
              disabled={Boolean(validationError)}
              onClick={handleGenerate}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-extrabold text-white shadow-md shadow-emerald-700/20 transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
            >
              {schedule ? (
                <>
                  <RefreshCw className="h-4 w-4" />
                  Acak Ulang Jadwal Adil
                </>
              ) : (
                <>
                  <Shuffle className="h-4 w-4" />
                  Submit &amp; Acak Jadwal Tanding
                </>
              )}
            </button>
            <p className="mt-1 text-center text-[11px] text-slate-500">
              Setiap klik menghasilkan variasi acak baru yang tetap seimbang.
            </p>
          </div>
        </div>

        {/* Optional Time Controls */}
        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-700">
            <input
              type="checkbox"
              checked={scheduleConfig.useTimeLabels}
              onChange={(e) => updateConfig('useTimeLabels', e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
            <CalendarClock className="h-3.5 w-3.5 text-emerald-700" />
            Tampilkan Jam Tanding
          </label>

          <button
            type="button"
            onClick={() => setShowRenamePanel((v) => !v)}
            className={`ml-auto inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
              showRenamePanel
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Pencil className="h-3.5 w-3.5" />
            Ubah Nama Tim
          </button>

          {scheduleConfig.useTimeLabels && (
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <label className="flex items-center gap-1.5 font-semibold text-slate-600">
                Mulai
                <input
                  type="time"
                  value={scheduleConfig.startTime}
                  onChange={(e) => updateConfig('startTime', e.target.value)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-bold text-slate-900 focus:border-emerald-500 focus:outline-none"
                />
              </label>
              <label className="flex items-center gap-1.5 font-semibold text-slate-600">
                Durasi
                <input
                  type="number"
                  min={5}
                  max={90}
                  value={scheduleConfig.matchDurationMinutes}
                  onChange={(e) =>
                    updateConfig(
                      'matchDurationMinutes',
                      Math.max(5, Math.min(90, parseInt(e.target.value, 10) || 15))
                    )
                  }
                  className="w-16 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-center font-bold text-slate-900 focus:border-emerald-500 focus:outline-none"
                />
                mnt
              </label>
              <label className="flex items-center gap-1.5 font-semibold text-slate-600">
                Jeda
                <input
                  type="number"
                  min={0}
                  max={30}
                  value={scheduleConfig.breakMinutes}
                  onChange={(e) =>
                    updateConfig(
                      'breakMinutes',
                      Math.max(0, Math.min(30, parseInt(e.target.value, 10) || 0))
                    )
                  }
                  className="w-14 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-center font-bold text-slate-900 focus:border-emerald-500 focus:outline-none"
                />
                mnt
              </label>
            </div>
          )}
        </div>

        {/* Validation alert */}
        {showRenamePanel && (
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700">
                Ubah Nama Tim (langsung memperbarui jadwal, tabel &amp; hasil cetak)
              </span>
              <span className="text-[10px] font-semibold text-slate-400">
                Kosongkan = default Tim A, B...
              </span>
            </div>
            <div className="grid gap-2 sm:grid-cols-3 md:grid-cols-6">
              {Array.from({ length: scheduleConfig.teamCount }, (_, i) => {
                const pal = getTeamPalette(i)
                const letter = getTeamLetter(i)
                return (
                  <div
                    key={i}
                    style={{ backgroundColor: pal.softBg, borderColor: pal.border }}
                    className="flex items-center gap-1.5 rounded-lg border px-2 py-1.5"
                  >
                    <span
                      style={{ backgroundColor: pal.headerBg }}
                      className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-extrabold text-white"
                    >
                      {letter}
                    </span>
                    <input
                      type="text"
                      maxLength={24}
                      value={teamNames?.[i] ?? ''}
                      onChange={(e) => onRenameTeam(i, e.target.value)}
                      placeholder={`Tim ${letter}`}
                      className="min-w-0 flex-1 bg-transparent text-xs font-bold text-slate-800 placeholder:font-semibold placeholder:text-slate-500/80 focus:outline-none"
                    />
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {validationError && (
          <div className="mt-4 flex flex-col gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-900 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{validationError}</span>
            </div>
            {suggestEvenMatch && (
              <button
                type="button"
                onClick={() => updateConfig('matchesPerTeam', suggestEvenMatch)}
                className="shrink-0 rounded-lg bg-rose-600 px-3 py-1.5 font-bold text-white hover:bg-rose-700"
              >
                Pakai {suggestEvenMatch}× Main
              </button>
            )}
          </div>
        )}
      </section>

      {/* Schedule Results */}
      {!schedule ? (
        <div className="mt-6 rounded-2xl border-2 border-dashed border-slate-200 bg-white/70 p-10 text-center">
          <Shuffle className="mx-auto h-10 w-10 text-emerald-600/70" />
          <h2 className="mt-3 text-base font-extrabold text-slate-800">
            Siap Membuat Jadwal Pertandingan
          </h2>
          <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">
            Masukkan jumlah tim &amp; jatah main per tim di atas, lalu klik{' '}
            <strong>Submit &amp; Acak Jadwal Tanding</strong> untuk menghasilkan urutan main yang
            merata tanpa tim menunggu terlalu lama.
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-6">
          {/* Fairness KPI Cards */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                Total Laga &amp; Sesi
              </div>
              <div className="mt-1 text-2xl font-extrabold text-slate-900">
                {schedule.totalMatches}{' '}
                <span className="text-sm font-semibold text-slate-500">
                  match · {schedule.totalSessions} sesi
                </span>
              </div>
            </div>
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 shadow-sm">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-emerald-800">
                <ShieldCheck className="h-3.5 w-3.5" />
                Jeda Tunggu Terlama
              </div>
              <div className="mt-1 text-2xl font-extrabold text-emerald-900">
                {schedule.overallMaxGap}{' '}
                <span className="text-sm font-semibold text-emerald-700">match jeda</span>
              </div>
            </div>
            <div
              className={`rounded-2xl border p-4 shadow-sm ${
                schedule.totalBackToBack === 0
                  ? 'border-emerald-200 bg-emerald-50/60'
                  : 'border-amber-200 bg-amber-50/70'
              }`}
            >
              <div
                className={`text-[11px] font-bold uppercase tracking-wide ${
                  schedule.totalBackToBack === 0 ? 'text-emerald-800' : 'text-amber-800'
                }`}
              >
                Main Beruntun (0 Jeda)
              </div>
              <div
                className={`mt-1 flex items-center gap-1.5 text-2xl font-extrabold ${
                  schedule.totalBackToBack === 0 ? 'text-emerald-900' : 'text-amber-900'
                }`}
              >
                {schedule.totalBackToBack === 0 && <CheckCircle2 className="h-5 w-5 text-emerald-600" />}
                {schedule.totalBackToBack}
                <span className="text-sm font-semibold opacity-75">kali</span>
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                Variasi Lawan
              </div>
              <div className="mt-1 text-2xl font-extrabold text-slate-900">
                {schedule.uniqueMatchups}{' '}
                <span className="text-sm font-semibold text-slate-500">
                  unik{schedule.repeatMatchups > 0 ? ` · ${schedule.repeatMatchups} ulang` : ''}
                </span>
              </div>
            </div>
          </div>

          {/* Match List + Export Actions */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">Urutan Jadwal Tanding</h2>
                <p className="text-xs text-slate-500">
                  {swapIdx !== null
                    ? `Match #${swapIdx + 1} dipilih — klik match lain untuk menukar urutannya.`
                    : 'Tips: Klik dua kartu match jika ingin menukar urutannya secara manual.'}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleCopyWhatsApp}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Salin WhatsApp
                </button>
                <button
                  type="button"
                  onClick={handleExportPng}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-slate-800"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download PNG Landscape
                </button>
              </div>
            </div>

            <div className="space-y-5">
              {groupMatchesBySession(schedule.matches).map((group) => (
                <div
                  key={group.sessionNumber}
                  className="overflow-hidden rounded-2xl border border-slate-200/90 bg-slate-50/40"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-emerald-800 to-emerald-700 px-4 py-2.5 text-white">
                    <div className="flex items-center gap-2">
                      <span className="rounded-lg bg-white/20 px-2.5 py-0.5 text-xs font-extrabold tracking-wide">
                        SESI {group.sessionNumber}
                      </span>
                      <span className="text-xs font-semibold text-emerald-100">
                        {group.matches.length} pertandingan
                      </span>
                    </div>
                    {schedule.sessionsAreExactPerTeam && (
                      <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-50">
                        Setiap tim main 1×
                      </span>
                    )}
                  </div>

                  <div className="grid gap-3 p-3.5 sm:grid-cols-2 lg:grid-cols-3">
                    {group.matches.map((m) => {
                      const idx = m.matchNumber - 1
                      const homePal = getTeamPalette(m.homeTeamIndex)
                      const awayPal = getTeamPalette(m.awayTeamIndex)
                      const isSelectedForSwap = swapIdx === idx

                      return (
                        <button
                          key={m.matchNumber}
                          type="button"
                          onClick={() => handleSwapMatch(idx)}
                          className={`group flex items-center gap-3 rounded-xl border p-3 text-left transition ${
                            isSelectedForSwap
                              ? 'border-emerald-600 bg-emerald-50 ring-2 ring-emerald-400/50'
                              : 'border-slate-200 bg-white hover:border-emerald-300 hover:shadow-xs'
                          }`}
                        >
                          <div
                            className={`flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl text-white ${
                              isSelectedForSwap ? 'bg-emerald-600' : 'bg-slate-900'
                            }`}
                          >
                            <span className="text-[9px] font-bold uppercase opacity-70">Match</span>
                            <span className="text-base font-extrabold leading-none">#{m.matchNumber}</span>
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span
                                style={{
                                  backgroundColor: homePal.badgeBg,
                                  color: homePal.headerBg,
                                  borderColor: homePal.border,
                                }}
                                className="flex-1 truncate rounded-lg border px-2 py-1.5 text-center text-xs font-extrabold"
                                title={getTeamDisplayName(m.homeTeamIndex, teamNames)}
                              >
                                {getTeamDisplayName(m.homeTeamIndex, teamNames)}
                              </span>
                              <span className="text-[11px] font-black text-slate-400">VS</span>
                              <span
                                style={{
                                  backgroundColor: awayPal.badgeBg,
                                  color: awayPal.headerBg,
                                  borderColor: awayPal.border,
                                }}
                                className="flex-1 truncate rounded-lg border px-2 py-1.5 text-center text-xs font-extrabold"
                                title={getTeamDisplayName(m.awayTeamIndex, teamNames)}
                              >
                                {getTeamDisplayName(m.awayTeamIndex, teamNames)}
                              </span>
                            </div>
                            <div className="mt-1.5 flex items-center justify-between text-[11px] font-semibold text-slate-500">
                              <span>{m.startTime && m.endTime ? `${m.startTime} – ${m.endTime}` : ' '}</span>
                              <span className="inline-flex items-center gap-1 opacity-0 transition group-hover:opacity-100">
                                <ArrowLeftRight className="h-3 w-3" />
                                Tukar
                              </span>
                            </div>
                          </div>
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Fairness Verification Table + Visual Timeline */}
          <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-4">
              <h2 className="text-base font-extrabold text-slate-900">
                Peta Giliran &amp; Keadilan per Tim
              </h2>
              <p className="text-xs text-slate-500">
                Titik berwarna = tim bermain · titik abu-abu = tim istirahat. Pastikan tidak ada
                deretan titik abu-abu yang terlalu panjang.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Tim</th>
                    <th className="px-3 py-3 text-center">Main</th>
                    <th className="px-3 py-3">Timeline Match (#1 s/d #{schedule.totalMatches})</th>
                    <th className="px-3 py-3 text-center">Jeda Terlama</th>
                    <th className="px-3 py-3 text-center">Beruntun</th>
                    <th className="px-5 py-3">Nomor Match</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {schedule.stats.map((st) => {
                    const pal = getTeamPalette(st.teamIndex)
                    const playedSet = new Set(st.matchNumbers)

                    return (
                      <tr key={st.teamIndex} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3">
                          <span
                            style={{
                              backgroundColor: pal.badgeBg,
                              color: pal.headerBg,
                              borderColor: pal.border,
                            }}
                            className="inline-flex items-center rounded-lg border px-2.5 py-1 font-extrabold"
                          >
                            {getTeamDisplayName(st.teamIndex, teamNames)}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-center font-extrabold text-slate-800">
                          {st.played}×
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex flex-wrap items-center gap-1">
                            {Array.from({ length: schedule.totalMatches }, (_, i) => {
                              const matchNum = i + 1
                              const isPlaying = playedSet.has(matchNum)
                              return (
                                <span
                                  key={matchNum}
                                  title={`Match #${matchNum}: ${isPlaying ? 'Main' : 'Istirahat'}`}
                                  style={isPlaying ? { backgroundColor: pal.headerBg } : undefined}
                                  className={`flex h-5 w-5 items-center justify-center rounded-md text-[9px] font-bold ${
                                    isPlaying ? 'text-white' : 'bg-slate-100 text-slate-400'
                                  }`}
                                >
                                  {matchNum}
                                </span>
                              )
                            })}
                          </div>
                        </td>
                        <td className="px-3 py-3 text-center">
                          <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-bold text-emerald-800">
                            {st.maxGap} laga
                          </span>
                        </td>
                        <td className="px-3 py-3 text-center">
                          <span
                            className={`rounded-md px-2 py-0.5 font-bold ${
                              st.backToBackCount === 0
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {st.backToBackCount}×
                          </span>
                        </td>
                        <td className="px-5 py-3 font-semibold text-slate-600">
                          {st.matchNumbers.map((n) => `#${n}`).join(', ')}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
