import {
  CalendarRange,
  Check,
  LayoutDashboard,
  RotateCcw,
  Shield,
  Users,
} from "lucide-react";
import logo from "./logo.jpg";
import type { StepId } from "../types";

interface StepperHeaderProps {
  currentStep: StepId;
  hasGeneratedTeams: boolean;
  onSelectStep: (step: StepId) => void;
  onResetAll: () => void;
}

const STEPS: Array<{
  id: StepId;
  title: string;
  subtitle: string;
  icon: typeof Users;
}> = [
  { id: 1, title: "Pembagian Tim", subtitle: "Jumlah & formasi", icon: Users },
  {
    id: 2,
    title: "Pembagian Posisi",
    subtitle: "Drag & drop pemain",
    icon: Shield,
  },
  {
    id: 3,
    title: "Pembagian Jadwal",
    subtitle: "Acak per sesi",
    icon: CalendarRange,
  },
  {
    id: 4,
    title: "Papan Strategi",
    subtitle: "Opsional • taktik",
    icon: LayoutDashboard,
  },
];

export function StepperHeader({
  currentStep,
  hasGeneratedTeams,
  onSelectStep,
  onResetAll,
}: StepperHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-emerald-950/10 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        {/* Brand */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onSelectStep(1)}
            className="flex items-center gap-2.5 text-left focus:outline-none"
          >
            <img
              src={logo}
              alt="Mini Soccer Malang"
              className="h-10 w-10 rounded-xl object-cover"
            />
            <div>
              <div className="text-[15px] font-extrabold tracking-tight text-slate-900">
                Mini Soccer <span className="text-black-700">Malang</span>
              </div>
              <div className="text-[11px] font-medium text-slate-500">
                Bagi tim, posisi &amp; jadwal otomatis
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={onResetAll}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 lg:hidden"
            title="Reset semua data"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>

        {/* 4-Step Navigation */}
        <nav
          aria-label="Tahapan"
          className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:flex lg:items-center lg:gap-1.5"
        >
          {STEPS.map((step, idx) => {
            const Icon = step.icon;
            const isActive = currentStep === step.id;
            const isCompleted =
              (step.id === 1 && hasGeneratedTeams && currentStep > 1) ||
              (step.id === 2 && currentStep === 3);
            const disabled = step.id === 2 && !hasGeneratedTeams;

            return (
              <div key={step.id} className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onSelectStep(step.id)}
                  className={`flex w-full items-center gap-2 rounded-xl border px-2.5 py-2 text-left transition sm:px-3.5 lg:w-auto ${
                    isActive
                      ? "border-emerald-600 bg-emerald-600 text-white shadow-sm shadow-emerald-700/20"
                      : isCompleted
                        ? "border-emerald-200 bg-emerald-50/80 text-emerald-900 hover:bg-emerald-100/80"
                        : disabled
                          ? "cursor-not-allowed border-slate-200/80 bg-slate-50 text-slate-400"
                          : "border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/40"
                  }`}
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                      isActive
                        ? "bg-white/20 text-white"
                        : isCompleted
                          ? "bg-emerald-600 text-white"
                          : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {isCompleted ? <Check className="h-3.5 w-3.5" /> : step.id}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1 truncate text-xs font-bold sm:text-[13px]">
                      <Icon className="hidden h-3.5 w-3.5 shrink-0 sm:inline" />
                      <span className="truncate">{step.title}</span>
                    </div>
                    <div
                      className={`hidden text-[11px] font-medium sm:block ${
                        isActive ? "text-emerald-100" : "text-slate-500"
                      }`}
                    >
                      {step.subtitle}
                    </div>
                  </div>
                </button>
                {idx < STEPS.length - 1 && (
                  <span
                    className="hidden h-px w-2.5 bg-slate-300 lg:inline-block"
                    aria-hidden="true"
                  />
                )}
              </div>
            );
          })}
        </nav>

        {/* Desktop reset button */}
        <button
          type="button"
          onClick={onResetAll}
          className="hidden items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 lg:inline-flex"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Data
        </button>
      </div>
    </header>
  );
}
