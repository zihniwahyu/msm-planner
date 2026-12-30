import { useEffect, useRef, useState } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { Step1Setup } from './components/Step1Setup'
import { Step2Positions } from './components/Step2Positions'
import { Step3Schedule } from './components/Step3Schedule'
import { Step4Tactics } from './components/Step4Tactics'
import { StepperHeader } from './components/StepperHeader'
import type {
  AppState,
  PlayerItem,
  ScheduleConfig,
  ScheduleSummary,
  StepId,
  TeamSetupConfig,
  TeamTacticsState,
} from './types'
import { getGkSlotKey, getOutfieldSlotKey } from './utils/constants'
import { createInitialState, loadState, saveState } from './utils/storage'

export default function App() {
  const [state, setState] = useState<AppState>(() => loadState())
  const [toast, setToast] = useState<string | null>(null)
  const toastTimerRef = useRef<number | null>(null)

  useEffect(() => {
    saveState(state)
  }, [state])

  const notify = (msg: string) => {
    setToast(msg)
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null)
    }, 3000)
  }

  const handleSelectStep = (step: StepId) => {
    if (step === 2 && !state.hasGeneratedTeams) return
    setState((prev) => ({ ...prev, currentStep: step }))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleChangeSetup = (setup: TeamSetupConfig) => {
    setState((prev) => ({ ...prev, setup }))
  }

  const handleRenameTeam = (teamIndex: number, name: string) => {
    setState((prev) => {
      const nextNames = { ...(prev.setup.teamNames ?? {}) }
      const trimmed = name
      if (trimmed.trim() === '') {
        delete nextNames[teamIndex]
      } else {
        nextNames[teamIndex] = trimmed
      }
      return {
        ...prev,
        setup: { ...prev.setup, teamNames: nextNames },
        generatedSetup: prev.generatedSetup
          ? { ...prev.generatedSetup, teamNames: nextNames }
          : null,
      }
    })
  }

  const handleGenerateTeams = () => {
    const cleanPositions = state.setup.positions
      .map((p) => ({ ...p, name: p.name.trim() || 'Posisi' }))
      .filter((p) => p.count > 0)

    const nextSetup: TeamSetupConfig = {
      ...state.setup,
      positions: cleanPositions,
      playersPerTeam: cleanPositions.reduce((s, p) => s + p.count, 0),
    }

    // Preserve valid existing assignments whose slot keys still exist
    const validKeys = new Set<string>()
    for (let t = 0; t < nextSetup.teamCount; t++) {
      for (const pos of cleanPositions) {
        for (let s = 0; s < pos.count; s++) {
          validKeys.add(getOutfieldSlotKey(t, pos.id, s))
        }
      }
    }
    for (let g = 0; g < nextSetup.gkCount; g++) {
      validKeys.add(getGkSlotKey(g))
    }

    const prunedAssignments: Record<string, string | null> = {}
    for (const [k, v] of Object.entries(state.assignments)) {
      if (validKeys.has(k) && v) prunedAssignments[k] = v
    }

    setState((prev) => ({
      ...prev,
      setup: nextSetup,
      generatedSetup: nextSetup,
      hasGeneratedTeams: true,
      assignments: prunedAssignments,
      scheduleConfig: {
        ...prev.scheduleConfig,
        teamCount: nextSetup.teamCount,
      },
      currentStep: 2,
    }))

    notify(
      `${nextSetup.teamCount} tim (Tim A s/d ${String.fromCharCode(64 + Math.min(26, nextSetup.teamCount))}) & ${nextSetup.gkCount} slot kiper siap diatur!`
    )
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleUpdateOutfieldPlayers = (outfieldPlayers: PlayerItem[]) => {
    setState((prev) => ({ ...prev, outfieldPlayers }))
  }

  const handleUpdateGkPlayers = (gkPlayers: PlayerItem[]) => {
    setState((prev) => ({ ...prev, gkPlayers }))
  }

  const handleUpdateAssignments = (assignments: Record<string, string | null>) => {
    setState((prev) => ({
      ...prev,
      assignments,
      // Reset cached tactical tokens so Step 4 always picks up latest Step 2 team rosters
      tacticsByTeam: {},
    }))
  }

  const handleChangeScheduleConfig = (scheduleConfig: ScheduleConfig) => {
    setState((prev) => ({ ...prev, scheduleConfig }))
  }

  const handleChangeSchedule = (schedule: ScheduleSummary | null) => {
    setState((prev) => ({ ...prev, schedule }))
  }

  const handleUpdateTeamTactics = (teamIndex: number, next: TeamTacticsState) => {
    setState((prev) => ({
      ...prev,
      tacticsByTeam: {
        ...(prev.tacticsByTeam ?? {}),
        [teamIndex]: next,
      },
    }))
  }

  const handleResetAll = () => {
    const confirmed = window.confirm(
      'Reset semua data (tim, pemain, kiper, dan jadwal)? Tindakan ini tidak bisa dibatalkan.'
    )
    if (!confirmed) return
    const fresh = createInitialState()
    setState(fresh)
    notify('Semua data telah direset.')
  }

  const hasExistingAssignments = Object.values(state.assignments).some(Boolean)

  return (
    <div className="flex min-h-screen flex-col">
      <StepperHeader
        currentStep={state.currentStep}
        hasGeneratedTeams={state.hasGeneratedTeams}
        onSelectStep={handleSelectStep}
        onResetAll={handleResetAll}
      />

      <main className="flex-1 pb-10">
        {state.currentStep === 1 && (
          <Step1Setup
            setup={state.setup}
            hasExistingAssignments={hasExistingAssignments}
            onChangeSetup={handleChangeSetup}
            onGenerate={handleGenerateTeams}
          />
        )}

        {state.currentStep === 2 && state.generatedSetup && (
          <Step2Positions
            setup={state.generatedSetup}
            outfieldPlayers={state.outfieldPlayers}
            gkPlayers={state.gkPlayers}
            assignments={state.assignments}
            onUpdateOutfieldPlayers={handleUpdateOutfieldPlayers}
            onUpdateGkPlayers={handleUpdateGkPlayers}
            onUpdateAssignments={handleUpdateAssignments}
            onRenameTeam={handleRenameTeam}
            onBack={() => handleSelectStep(1)}
            onNext={() => handleSelectStep(3)}
            onNotify={notify}
          />
        )}

        {state.currentStep === 3 && (
          <Step3Schedule
            eventTitle={state.setup.eventTitle}
            eventSubtitle={state.setup.eventSubtitle}
            teamNames={state.setup.teamNames}
            scheduleConfig={state.scheduleConfig}
            schedule={state.schedule}
            onRenameTeam={handleRenameTeam}
            onChangeConfig={handleChangeScheduleConfig}
            onChangeSchedule={handleChangeSchedule}
            onBack={() => handleSelectStep(state.hasGeneratedTeams ? 2 : 1)}
            onOpenTactics={() => handleSelectStep(4)}
            onNotify={notify}
          />
        )}

        {state.currentStep === 4 && (
          <Step4Tactics
            setup={state.generatedSetup ?? state.setup}
            outfieldPlayers={state.outfieldPlayers}
            gkPlayers={state.gkPlayers}
            assignments={state.assignments}
            tacticsByTeam={state.tacticsByTeam ?? {}}
            onUpdateTeamTactics={handleUpdateTeamTactics}
            onBack={() => handleSelectStep(3)}
            onNotify={notify}
          />
        )}
      </main>

      <footer className="border-t border-slate-200/80 bg-white/70 py-4 text-center text-xs font-medium text-slate-500">
        Mini Soccer Malang — Planner System
      </footer>

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full bg-slate-900 px-4 py-2.5 text-xs font-bold text-white shadow-xl"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  )
}
