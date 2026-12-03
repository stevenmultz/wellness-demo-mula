"use client";

import type { ComponentType } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, Check, ChevronLeft, Loader2 } from "lucide-react";
import { HeaderBackButton, getModalPortalRoot } from "../shared";
import type { FillIconProps } from "../sharedFillIcons";

interface DailyQuickModalsProps {
  isId: boolean;
  selectedLocked: boolean;
  isAnytime: boolean;
  stepsModalOpen: boolean;
  onCloseStepsModal: () => void;
  stepsInput: string;
  setStepsInput: (v: string) => void;
  stepsError: string | null;
  setStepsError: (v: string | null) => void;
  parsedDraftSteps: number;
  stepsBusy: boolean;
  onSaveStepsModal: () => Promise<void> | void;
  weightModalOpen: boolean;
  onCloseWeightModal: () => void;
  weightInput: string;
  setWeightInput: (v: string) => void;
  waistInput: string;
  setWaistInput: (v: string) => void;
  weightBusy: boolean;
  latestWeightKg: number | null;
  onSaveWeightModal: () => Promise<void> | void;
  nextTaskPrompt: {
    title: string;
    subtitle: string;
    remainingCount: number;
    Icon: ComponentType<FillIconProps>;
    onContinue: () => void;
  } | null;
  onDismissNextTaskPrompt: () => void;
}

export function DailyQuickModals({
  isId,
  selectedLocked,
  isAnytime,
  stepsModalOpen,
  onCloseStepsModal,
  stepsInput,
  setStepsInput,
  stepsError,
  setStepsError,
  parsedDraftSteps,
  stepsBusy,
  onSaveStepsModal,
  weightModalOpen,
  onCloseWeightModal,
  weightInput,
  setWeightInput,
  waistInput,
  setWaistInput,
  weightBusy,
  latestWeightKg,
  onSaveWeightModal,
  nextTaskPrompt,
  onDismissNextTaskPrompt,
}: DailyQuickModalsProps) {
  if (typeof document === "undefined") return null;

  return (
    <>
      {stepsModalOpen &&
        createPortal(
          <div
            onTouchStart={(e) => e.stopPropagation()}
            onTouchMove={(e) => e.stopPropagation()}
            onTouchEnd={(e) => e.stopPropagation()}
            className="fixed inset-0 z-[80] h-[100dvh] w-full bg-[#f6f6f4] dark:bg-[#0e0e0e] text-zinc-900 dark:text-zinc-100 overflow-hidden"
          >
            <div className="h-full w-full overflow-y-auto overscroll-contain bg-[#f6f6f4] dark:bg-[#0e0e0e] text-zinc-900 dark:text-zinc-100 flex flex-col">
              <header
                style={{ paddingTop: "env(safe-area-inset-top)" }}
                className="sticky top-0 z-10 w-full bg-[#f6f6f4]/95 dark:bg-[#0e0e0e]/95 backdrop-blur-md"
              >
                <div className="max-w-5xl mx-auto px-4 sm:px-8 min-h-14 py-2 flex items-center justify-between gap-3">
                  <HeaderBackButton
                    onClick={onCloseStepsModal}
                    ariaLabel="Back to dashboard"
                  />

                  <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400 tabular-nums truncate max-w-[60%]">
                    Daily Steps · 1 / 1
                  </span>
                </div>
              </header>

              <div
                className="w-full max-w-xl mx-auto flex-1 flex flex-col px-4 sm:px-6 pt-6 sm:pt-8"
                style={{ paddingBottom: "max(2.5rem, env(safe-area-inset-bottom))" }}
              >
                <div className="flex items-center gap-1.5 w-full">
                  <div className="h-1 flex-1 rounded-full bg-zinc-950 dark:bg-white" />
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void onSaveStepsModal();
                  }}
                  className="flex-1 flex flex-col justify-between gap-8 pt-6 min-w-0"
                >
                  <div className="space-y-6 min-w-0">
                    <div className="space-y-1.5">
                      <h2 className="text-xl sm:text-2xl font-geometric font-normal tracking-tight text-zinc-950 dark:text-white leading-snug">
                        {isId
                          ? "Berapa langkah Anda hari ini?"
                          : "How many steps did you take today?"}
                      </h2>
                      <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">
                        {isId
                          ? "Masukkan jumlah langkah Anda atau sesuaikan dengan tombol -100 dan +100."
                          : "Enter your step count or adjust using the -100 and +100 buttons."}
                      </p>
                    </div>

                    {(() => {
                      const safeVal = Math.max(0, parsedDraftSteps);
                      const isReadOnly = selectedLocked && !isAnytime;

                      const adjustStepsBy = (delta: number) => {
                        if (isReadOnly) return;
                        const next = Math.max(0, Math.min(100000, safeVal + delta));
                        setStepsInput(String(next));
                        setStepsError(null);
                      };

                      return (
                        <div className="p-5 rounded-2xl bg-white/85 dark:bg-[#141414] border border-zinc-200/80 dark:border-white/10">
                          <div className="flex items-center gap-2.5">
                            <button
                              type="button"
                              disabled={isReadOnly || safeVal <= 0}
                              onClick={() => adjustStepsBy(-100)}
                              aria-label="Subtract 100 steps"
                              className="h-14 px-4 rounded-xl border border-zinc-200 dark:border-white/15 bg-zinc-50 dark:bg-white/[0.05] text-sm font-mono font-semibold text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-white/10 disabled:opacity-35 disabled:pointer-events-none shrink-0 transition active:scale-95 cursor-pointer"
                            >
                              -100
                            </button>

                            <input
                              id="direct-steps-count-input"
                              type="number"
                              inputMode="numeric"
                              min={0}
                              max={100000}
                              aria-label={isId ? "Jumlah langkah" : "Step count"}
                              disabled={isReadOnly}
                              autoFocus={!isReadOnly}
                              placeholder="0"
                              value={stepsInput}
                              onChange={(e) => {
                                setStepsInput(e.target.value);
                                setStepsError(null);
                              }}
                              className="flex-1 min-w-0 h-14 px-3 rounded-xl border border-zinc-200 dark:border-white/15 bg-white dark:bg-[#18181b] text-center text-2xl font-geometric font-semibold tabular-nums text-zinc-950 dark:text-white placeholder:text-zinc-400 outline-none focus:border-zinc-950 dark:focus:border-white disabled:opacity-60 transition"
                            />

                            <button
                              type="button"
                              disabled={isReadOnly || safeVal >= 100000}
                              onClick={() => adjustStepsBy(100)}
                              aria-label="Add 100 steps"
                              className="h-14 px-4 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 text-sm font-mono font-semibold hover:opacity-90 disabled:opacity-35 disabled:pointer-events-none shrink-0 transition active:scale-95 cursor-pointer"
                            >
                              +100
                            </button>
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                  <div className="space-y-3 pt-2">
                    {stepsError && (
                      <div className="p-3.5 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 text-xs text-red-600 dark:text-red-400 font-sans font-medium leading-relaxed">
                        {stepsError}
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={onCloseStepsModal}
                        disabled={stepsBusy}
                        className="h-11 px-4 rounded-full bg-[#ECECEA] dark:bg-white/10 text-zinc-900 dark:text-zinc-100 hover:bg-zinc-200/80 dark:hover:bg-white/15 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 active:scale-95 disabled:opacity-40 transition cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                        <span>Back</span>
                      </button>

                      <button
                        type="submit"
                        disabled={stepsBusy}
                        className="group h-11 px-6 rounded-full bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 hover:opacity-90 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 active:scale-95 disabled:opacity-40 transition cursor-pointer"
                      >
                        {stepsBusy ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Check className="w-4 h-4" />
                        )}
                        <span>{selectedLocked && !isAnytime ? "Close" : "Save"}</span>
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            </div>
          </div>,
          getModalPortalRoot()
        )}

      {weightModalOpen &&
        createPortal(
          <div
            onTouchStart={(e) => e.stopPropagation()}
            onTouchMove={(e) => e.stopPropagation()}
            onTouchEnd={(e) => e.stopPropagation()}
            className="fixed inset-0 z-[80] h-[100dvh] w-full bg-[#f6f6f4] dark:bg-[#0e0e0e] text-zinc-900 dark:text-zinc-100 overflow-hidden"
          >
            <div className="h-full w-full overflow-y-auto overscroll-contain bg-[#f6f6f4] dark:bg-[#0e0e0e] text-zinc-900 dark:text-zinc-100 flex flex-col">
              <header
                style={{ paddingTop: "env(safe-area-inset-top)" }}
                className="sticky top-0 z-10 w-full bg-[#f6f6f4]/95 dark:bg-[#0e0e0e]/95 backdrop-blur-md"
              >
                <div className="max-w-5xl mx-auto px-4 sm:px-8 min-h-14 py-2 flex items-center justify-between gap-3">
                  <HeaderBackButton
                    onClick={onCloseWeightModal}
                    ariaLabel="Back to dashboard"
                  />

                  <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400 tabular-nums truncate max-w-[60%]">
                    Weight · 1 / 1
                  </span>
                </div>
              </header>

              <div
                className="w-full max-w-xl mx-auto flex-1 flex flex-col px-4 sm:px-6 pt-6 sm:pt-8"
                style={{ paddingBottom: "max(2.5rem, env(safe-area-inset-bottom))" }}
              >
                <div className="flex items-center gap-1.5 w-full">
                  <div className="h-1 flex-1 rounded-full bg-zinc-950 dark:bg-white" />
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void onSaveWeightModal();
                  }}
                  className="flex-1 flex flex-col justify-between gap-8 pt-6 min-w-0"
                >
                  <div className="space-y-6 min-w-0">
                    <div className="space-y-1.5">
                      <h2 className="text-xl sm:text-2xl font-geometric font-medium tracking-tight text-zinc-950 dark:text-white leading-tight">
                        {isId ? "Catat berat badan Anda" : "Log your body weight"}
                      </h2>
                      <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">
                        {isId
                          ? "Opsional — otomatis memperbarui metrik Weight bulanan dan target kalori personal Anda."
                          : "Optional — automatically updates your monthly Weight metric and personalized calorie target."}
                      </p>
                    </div>

                    <div className="space-y-4">
                      <div className="space-y-2">
                        <label
                          htmlFor="daily-weight-kg-input"
                          className="text-xs font-medium text-zinc-600 dark:text-zinc-400 block"
                        >
                          {isId ? "Berat Badan (kg)" : "Body Weight (kg)"}
                        </label>
                        <input
                          id="daily-weight-kg-input"
                          type="number"
                          step="0.1"
                          min={20}
                          max={300}
                          required
                          autoFocus
                          value={weightInput}
                          onChange={(e) => setWeightInput(e.target.value)}
                          placeholder={latestWeightKg ? String(latestWeightKg) : "68.5"}
                          className="w-full h-12 px-4 rounded-2xl border border-zinc-200 dark:border-white/15 bg-white dark:bg-[#141414] text-base font-mono text-zinc-950 dark:text-white placeholder:text-zinc-400 outline-none focus:border-zinc-950 dark:focus:border-white"
                        />
                      </div>

                      <div className="space-y-2">
                        <label
                          htmlFor="daily-waist-cm-input"
                          className="text-xs font-medium text-zinc-600 dark:text-zinc-400 block"
                        >
                          {isId ? "Lingkar Pinggang (cm · Opsional)" : "Waist Circumference (cm · Optional)"}
                        </label>
                        <input
                          id="daily-waist-cm-input"
                          type="number"
                          step="0.5"
                          min={40}
                          max={200}
                          value={waistInput}
                          onChange={(e) => setWaistInput(e.target.value)}
                          placeholder="80"
                          className="w-full h-12 px-4 rounded-2xl border border-zinc-200 dark:border-white/15 bg-white dark:bg-[#141414] text-base font-mono text-zinc-950 dark:text-white placeholder:text-zinc-400 outline-none focus:border-zinc-950 dark:focus:border-white"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-2">
                    <button
                      type="button"
                      onClick={onCloseWeightModal}
                      disabled={weightBusy}
                      className="h-11 px-4 rounded-full bg-[#ECECEA] dark:bg-white/10 text-zinc-900 dark:text-zinc-100 hover:bg-zinc-200/80 dark:hover:bg-white/15 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 active:scale-95 disabled:opacity-40 transition cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>Back</span>
                    </button>

                    <button
                      type="submit"
                      disabled={
                        weightBusy ||
                        !Number.isFinite(Number(weightInput)) ||
                        Number(weightInput) < 20 ||
                        Number(weightInput) > 300
                      }
                      className="group h-11 px-6 rounded-full bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 hover:opacity-90 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 active:scale-95 disabled:opacity-40 transition cursor-pointer"
                    >
                      {weightBusy ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Check className="w-4 h-4" />
                      )}
                      <span>Save</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>,
          getModalPortalRoot()
        )}

      {nextTaskPrompt &&
        createPortal(
          <div
            onClick={onDismissNextTaskPrompt}
            className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="next-task-prompt-title"
              className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#141414] border border-zinc-200 dark:border-white/15 p-5 sm:p-6 space-y-4 shadow-2xl"
            >
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-full bg-[var(--semantic-green)] text-white flex items-center justify-center shrink-0">
                  <Check className="w-4 h-4 stroke-[3]" />
                </span>
                <div>
                  <h3
                    id="next-task-prompt-title"
                    className="text-base font-geometric font-semibold text-zinc-950 dark:text-white leading-tight"
                  >
                    Saved! Continue to next task?
                  </h3>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {nextTaskPrompt.remainingCount}{" "}
                    {nextTaskPrompt.remainingCount === 1 ? "task" : "tasks"} remaining
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#ececea] dark:bg-white/[0.05] border border-zinc-200/70 dark:border-white/10 flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl bg-white dark:bg-white/10 text-zinc-900 dark:text-white flex items-center justify-center shrink-0">
                  <nextTaskPrompt.Icon className="w-5 h-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-zinc-950 dark:text-white truncate">
                    {nextTaskPrompt.title}
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                    {nextTaskPrompt.subtitle}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onDismissNextTaskPrompt}
                  className="h-10 rounded-full bg-zinc-200/75 dark:bg-white/10 text-zinc-800 dark:text-zinc-200 text-xs font-semibold hover:bg-zinc-300/70 dark:hover:bg-white/15 active:scale-95 transition cursor-pointer"
                >
                  Later
                </button>
                <button
                  type="button"
                  onClick={nextTaskPrompt.onContinue}
                  className="h-10 rounded-full bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:opacity-90 active:scale-95 transition cursor-pointer"
                >
                  <span>Continue</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>,
          getModalPortalRoot()
        )}
    </>
  );
}
