"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { usePlanner } from "@/context/PlannerContext";
import {
  IconBook,
  IconCalendar,
  IconCheck,
  IconDashboard,
  IconPause,
  IconPlay,
  IconSparkles,
} from "@/components/Icons";

const links = [
  { href: "/", label: "Dashboard", icon: IconDashboard },
  { href: "/subjects", label: "Subjects", icon: IconBook },
  { href: "/planner", label: "Planner", icon: IconCalendar },
];

function formatClock(totalSecs) {
  const m = Math.floor(totalSecs / 60);
  const s = totalSecs % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function Navbar() {
  const pathname = usePathname();
  const {
    subjects,
    sessions,
    activeTimerSession,
    timerSecondsLeft,
    timerRunning,
    toggleTimer,
    completeTimerSession,
  } = usePlanner();

  const missedCount = sessions.filter((s) => s.status === "missed").length;

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-500/25">
              <IconSparkles className="h-4.5 w-4.5" />
            </span>
            <div>
              <span className="block text-sm font-bold tracking-tight text-slate-900 sm:text-base">
                StudyFlow
              </span>
              <span className="hidden text-[11px] font-medium text-slate-500 sm:block">
                AI Exam Planner
              </span>
            </div>
          </Link>

          <nav
            aria-label="Primary"
            className="hidden items-center gap-1 rounded-full border border-slate-200/80 bg-slate-100/80 p-1 sm:flex"
          >
            {links.map(({ href, label, icon: Icon }) => {
              const active = pathname === href;
              const badge =
                href === "/subjects" && subjects.length > 0
                  ? subjects.length
                  : href === "/planner" && missedCount > 0
                    ? missedCount
                    : null;

              return (
                <Link
                  key={href}
                  href={href}
                  className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
                    active
                      ? "bg-white text-indigo-600 shadow-xs ring-1 ring-slate-200/80"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{label}</span>
                  {badge !== null && (
                    <span
                      className={`ml-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                        href === "/planner" && missedCount > 0
                          ? "bg-amber-100 text-amber-700"
                          : active
                            ? "bg-indigo-50 text-indigo-700"
                            : "bg-slate-200/70 text-slate-600"
                      }`}
                    >
                      {badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            {activeTimerSession ? (
              <div className="flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50/90 py-1 pr-1.5 pl-3 text-xs font-medium text-indigo-900">
                <span className="h-2 w-2 animate-pulse rounded-full bg-indigo-600" />
                <span className="max-w-[110px] truncate hidden md:inline">
                  {activeTimerSession.topic}
                </span>
                <span className="font-mono text-xs font-bold tabular-nums text-indigo-700">
                  {formatClock(timerSecondsLeft)}
                </span>
                <button
                  type="button"
                  onClick={toggleTimer}
                  title={timerRunning ? "Pause focus timer" : "Resume focus timer"}
                  className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-indigo-600 shadow-2xs transition hover:bg-indigo-100"
                >
                  {timerRunning ? (
                    <IconPause className="h-3 w-3" />
                  ) : (
                    <IconPlay className="h-3 w-3" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={completeTimerSession}
                  title="Mark session done"
                  className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-white transition hover:bg-emerald-700"
                >
                  <IconCheck className="h-3 w-3" />
                </button>
              </div>
            ) : (
              <Link
                href="/planner"
                className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-600 sm:text-sm"
              >
                <IconSparkles className="h-3.5 w-3.5" />
                <span>AI Plan</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Mobile bottom navigation */}
      <nav
        aria-label="Mobile"
        className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-slate-200 bg-white/95 px-2 py-1.5 backdrop-blur-md sm:hidden"
      >
        {links.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={`flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px] font-medium transition ${
                active ? "text-indigo-600" : "text-slate-500"
              }`}
            >
              <Icon className="h-4.5 w-4.5" />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
