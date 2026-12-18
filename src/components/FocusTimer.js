"use client";

import { usePlanner } from "@/context/PlannerContext";
import {
  IconCheck,
  IconPause,
  IconPlay,
  IconUndo,
  IconX,
} from "@/components/Icons";

function formatClock(totalSecs) {
  const m = Math.floor(totalSecs / 60);
  const s = totalSecs % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function FocusTimer() {
  const {
    subjects,
    activeTimerSession,
    timerDurationSecs,
    timerSecondsLeft,
    timerRunning,
    setTimerPreset,
    toggleTimer,
    resetTimer,
    stopTimer,
    completeTimerSession,
  } = usePlanner();

  if (!activeTimerSession) return null;

  const subject = subjects.find((s) => s.id === activeTimerSession.subjectId);
  const pct =
    timerDurationSecs > 0
      ? Math.round(((timerDurationSecs - timerSecondsLeft) / timerDurationSecs) * 100)
      : 0;

  return (
    <section className="animate-fade-in rounded-2xl border border-indigo-200/80 bg-gradient-to-br from-indigo-950 via-slate-900 to-indigo-900 p-5 text-white shadow-lg shadow-indigo-950/15">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: subject?.color || "#818cf8" }}
            />
            <span className="text-xs font-semibold uppercase tracking-wider text-indigo-200">
              Focus Session · {subject?.name || "Study"}
            </span>
          </div>
          <h3 className="mt-1 truncate text-lg font-semibold text-white">
            {activeTimerSession.topic}
          </h3>
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {[25, 45, activeTimerSession.durationMins]
              .filter((v, i, a) => v >= 15 && a.indexOf(v) === i)
              .map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setTimerPreset(mins)}
                  className={`rounded-full px-2.5 py-1 text-xs font-medium transition ${
                    timerDurationSecs === mins * 60
                      ? "bg-white text-slate-900"
                      : "bg-white/10 text-indigo-100 hover:bg-white/20"
                  }`}
                >
                  {mins}m
                </button>
              ))}
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="font-mono text-3xl font-bold tracking-tight tabular-nums sm:text-4xl">
              {formatClock(timerSecondsLeft)}
            </p>
            <p className="text-[11px] text-indigo-200">
              {timerSecondsLeft === 0
                ? "Time's up! Mark session done"
                : timerRunning
                  ? "Focus mode active"
                  : "Paused"}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTimer}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-slate-900 shadow-xs transition hover:bg-indigo-50"
              aria-label={timerRunning ? "Pause timer" : "Start timer"}
            >
              {timerRunning ? (
                <IconPause className="h-4 w-4" />
              ) : (
                <IconPlay className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={resetTimer}
              title="Reset timer"
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/20"
              aria-label="Reset timer"
            >
              <IconUndo className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={completeTimerSession}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-400"
            >
              <IconCheck className="h-4 w-4" />
              <span>Done</span>
            </button>

            <button
              type="button"
              onClick={stopTimer}
              title="Close focus timer"
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-indigo-200 transition hover:bg-white/20 hover:text-white"
              aria-label="Close focus timer"
            >
              <IconX className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
        <div
          className="h-full rounded-full bg-gradient-to-r from-indigo-400 to-emerald-400 transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
    </section>
  );
}
