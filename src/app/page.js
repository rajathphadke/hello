"use client";

import { useState } from "react";
import Link from "next/link";
import { usePlanner } from "@/context/PlannerContext";
import {
  daysUntil,
  formatDate,
  formatDayHeader,
  formatDuration,
  todayStr,
} from "@/lib/date";
import StatCard from "@/components/StatCard";
import SessionCard from "@/components/SessionCard";
import SessionModal from "@/components/SessionModal";
import FocusTimer from "@/components/FocusTimer";
import Loader from "@/components/Loader";
import ErrorMessage from "@/components/ErrorMessage";
import {
  IconAlert,
  IconArrowRight,
  IconBook,
  IconCalendar,
  IconCheck,
  IconClock,
  IconPlus,
  IconSparkles,
} from "@/components/Icons";

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default function Dashboard() {
  const {
    subjects,
    sessions,
    loading,
    error,
    setError,
    addSession,
    updateSession,
    deleteSession,
    setSessionStatus,
    activeTimerSession,
    startTimer,
  } = usePlanner();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingSession, setEditingSession] = useState(null);
  const [showPastExams, setShowPastExams] = useState(false);

  if (loading) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Loader text="Loading your study dashboard..." />
      </main>
    );
  }

  const today = todayStr();
  const active = sessions.filter((s) => s.status !== "rescheduled");
  const todaySessions = active.filter((s) => s.date === today);
  const todayDone = todaySessions.filter((s) => s.status === "done");
  const todayTotalMins = todaySessions.reduce((acc, s) => acc + (s.durationMins || 0), 0);
  const todayDoneMins = todayDone.reduce((acc, s) => acc + (s.durationMins || 0), 0);
  const todayPct = todayTotalMins
    ? Math.round((todayDoneMins / todayTotalMins) * 100)
    : 0;

  const doneCount = active.filter((s) => s.status === "done").length;
  const doneMins = active
    .filter((s) => s.status === "done")
    .reduce((acc, s) => acc + (s.durationMins || 0), 0);
  const missedCount = active.filter((s) => s.status === "missed").length;
  const progress = active.length
    ? Math.round((doneCount / active.length) * 100)
    : 0;

  const upcomingExams = subjects
    .filter((s) => daysUntil(s.examDate) >= 0)
    .sort((a, b) => a.examDate.localeCompare(b.examDate));
  const pastExams = subjects.filter((s) => daysUntil(s.examDate) < 0);
  const nextExam = upcomingExams[0];
  const nextExamDays = nextExam ? daysUntil(nextExam.examDate) : null;

  const upcomingQueue = active
    .filter((s) => s.date > today && s.status === "planned")
    .slice(0, 4);

  async function handleSaveModal(payload) {
    if (editingSession) {
      return Boolean(await updateSession(editingSession.id, payload));
    }
    return Boolean(await addSession(payload));
  }

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            {formatDayHeader(today)}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {getGreeting()}, ready to study?
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Stay on top of your exam countdowns and daily study blocks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {subjects.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setEditingSession(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50"
            >
              <IconPlus className="h-4 w-4" />
              <span>Add session</span>
            </button>
          )}
          <Link
            href="/planner"
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
          >
            <IconSparkles className="h-4 w-4" />
            <span>Open AI Planner</span>
          </Link>
        </div>
      </header>

      <ErrorMessage message={error} onClose={() => setError(null)} />

      <FocusTimer />

      {subjects.length === 0 ? (
        <section className="rounded-3xl border border-slate-200/80 bg-white/95 p-8 text-center shadow-sm sm:p-12">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <IconBook className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-xl font-bold text-slate-900">
            Build your exam study plan in minutes
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
            Add your subjects, exam dates, and syllabi. StudyFlow uses Gemini AI
            to break down topics and schedule focused study sessions every day.
          </p>

          <div className="mx-auto mt-8 grid max-w-2xl grid-cols-1 gap-3 text-left sm:grid-cols-3">
            {[
              { step: "1", title: "Add subjects", desc: "Enter exam dates and syllabus topics." },
              { step: "2", title: "Generate AI plan", desc: "Set daily study hours and let AI balance load." },
              { step: "3", title: "Focus & track", desc: "Use the focus timer and auto-replan missed work." },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-slate-200/70 bg-slate-50/80 p-4"
              >
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                  {item.step}
                </span>
                <p className="mt-2 text-sm font-semibold text-slate-900">
                  {item.title}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">{item.desc}</p>
              </div>
            ))}
          </div>

          <Link
            href="/subjects"
            className="mt-8 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
          >
            <span>Add your first subject</span>
            <IconArrowRight className="h-4 w-4" />
          </Link>
        </section>
      ) : (
        <>
          <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
            <StatCard
              label="Next exam"
              value={
                nextExam
                  ? nextExamDays === 0
                    ? "Today"
                    : `${nextExamDays}d`
                  : "—"
              }
              hint={
                nextExam
                  ? `${nextExam.name} · ${formatDate(nextExam.examDate)}`
                  : "No upcoming exams"
              }
              tone={nextExamDays !== null && nextExamDays <= 3 ? "rose" : "indigo"}
              icon={<IconCalendar className="h-4 w-4" />}
            />

            <StatCard
              label="Today's study"
              value={todayTotalMins ? formatDuration(todayTotalMins) : "0m"}
              hint={
                todaySessions.length
                  ? `${todayDone.length} of ${todaySessions.length} sessions done`
                  : "No sessions scheduled today"
              }
              tone="slate"
              icon={<IconClock className="h-4 w-4" />}
            />

            <StatCard
              label="Overall progress"
              value={`${progress}%`}
              hint={`${doneCount} of ${active.length} done · ${formatDuration(doneMins)}`}
              tone="emerald"
              icon={<IconCheck className="h-4 w-4" />}
            />

            <StatCard
              label="Missed sessions"
              value={missedCount}
              hint={
                missedCount > 0
                  ? "Re-plan on the Planner page"
                  : "All sessions on track"
              }
              tone={missedCount > 0 ? "amber" : "emerald"}
              icon={<IconAlert className="h-4 w-4" />}
            />
          </section>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Left: Today's Queue & Up Next */}
            <div className="space-y-6 lg:col-span-2">
              <section className="rounded-2xl border border-slate-200/80 bg-white/95 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(15,23,42,0.08)]">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Today&apos;s study queue
                    </h2>
                    <p className="text-xs text-slate-500">
                      {todaySessions.length > 0
                        ? `${formatDuration(todayDoneMins)} completed of ${formatDuration(todayTotalMins)} planned`
                        : "Your daily study tasks appear here"}
                    </p>
                  </div>
                  <Link
                    href="/planner"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                  >
                    <span>Full schedule</span>
                    <IconArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                {todayTotalMins > 0 && (
                  <div className="mt-3">
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-emerald-500 transition-all duration-300"
                        style={{ width: `${todayPct}%` }}
                      />
                    </div>
                  </div>
                )}

                <div className="mt-4 space-y-2.5">
                  {todaySessions.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center">
                      <p className="text-sm font-medium text-slate-600">
                        Nothing scheduled for today.
                      </p>
                      <div className="mt-3 flex flex-wrap justify-center gap-2">
                        <Link
                          href="/planner"
                          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                        >
                          <IconSparkles className="h-3.5 w-3.5" />
                          <span>Generate AI plan</span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSession(null);
                            setModalOpen(true);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <IconPlus className="h-3.5 w-3.5" />
                          <span>Add custom session</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    todaySessions.map((session) => (
                      <SessionCard
                        key={session.id}
                        session={session}
                        subject={subjects.find((s) => s.id === session.subjectId)}
                        onStatus={setSessionStatus}
                        onFocus={startTimer}
                        onEdit={(s) => {
                          setEditingSession(s);
                          setModalOpen(true);
                        }}
                        onDelete={(s) => deleteSession(s.id)}
                        isFocused={activeTimerSession?.id === session.id}
                      />
                    ))
                  )}
                </div>
              </section>

              {upcomingQueue.length > 0 && (
                <section className="rounded-2xl border border-slate-200/80 bg-white/95 p-5 shadow-2xs">
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="text-sm font-bold text-slate-900">
                      Up next in your plan
                    </h2>
                    <Link
                      href="/planner"
                      className="text-xs font-semibold text-indigo-600 hover:underline"
                    >
                      View all
                    </Link>
                  </div>
                  <div className="space-y-2.5">
                    {upcomingQueue.map((session) => (
                      <SessionCard
                        key={session.id}
                        session={session}
                        subject={subjects.find((s) => s.id === session.subjectId)}
                        onStatus={setSessionStatus}
                        onFocus={startTimer}
                        showDate
                      />
                    ))}
                  </div>
                </section>
              )}
            </div>

            {/* Right: Upcoming Exam Readiness */}
            <aside className="space-y-4">
              <section className="rounded-2xl border border-slate-200/80 bg-white/95 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(15,23,42,0.08)]">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-slate-900">
                    Upcoming exams
                  </h2>
                  <Link
                    href="/subjects"
                    className="text-xs font-semibold text-indigo-600 hover:underline"
                  >
                    Manage
                  </Link>
                </div>

                {upcomingExams.length === 0 ? (
                  <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-center">
                    <p className="text-xs text-slate-500">
                      No future exam dates yet. Add or update a subject on the
                      Subjects page.
                    </p>
                    <Link
                      href="/subjects"
                      className="mt-2.5 inline-block text-xs font-semibold text-indigo-600 hover:underline"
                    >
                      Go to Subjects →
                    </Link>
                  </div>
                ) : (
                  <div className="mt-4 space-y-3">
                    {upcomingExams.map((s) => {
                      const d = daysUntil(s.examDate);
                      const subSessions = active.filter(
                        (item) => item.subjectId === s.id
                      );
                      const subDone = subSessions.filter(
                        (item) => item.status === "done"
                      ).length;
                      const subPct = subSessions.length
                        ? Math.round((subDone / subSessions.length) * 100)
                        : 0;

                      return (
                        <div
                          key={s.id}
                          className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className="h-2.5 w-2.5 shrink-0 rounded-full"
                                style={{ backgroundColor: s.color }}
                              />
                              <p className="truncate text-sm font-semibold text-slate-900">
                                {s.name}
                              </p>
                            </div>
                            <span
                              className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                                d <= 3
                                  ? "bg-rose-100 text-rose-700"
                                  : d <= 7
                                    ? "bg-amber-100 text-amber-700"
                                    : "bg-slate-200/70 text-slate-700"
                              }`}
                            >
                              {d === 0 ? "Today" : `${d}d left`}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-500">
                            {formatDate(s.examDate)} ·{" "}
                            {subSessions.length
                              ? `${subDone}/${subSessions.length} sessions`
                              : "No plan yet"}
                          </p>
                          {subSessions.length > 0 && (
                            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/70">
                              <div
                                className="h-full rounded-full transition-all"
                                style={{
                                  width: `${subPct}%`,
                                  backgroundColor: s.color,
                                }}
                              />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {pastExams.length > 0 && (
                  <div className="mt-4 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => setShowPastExams((v) => !v)}
                      className="text-xs font-medium text-slate-500 hover:text-slate-800"
                    >
                      {showPastExams ? "Hide" : "Show"} {pastExams.length} past exam
                      {pastExams.length > 1 ? "s" : ""}
                    </button>
                    {showPastExams && (
                      <div className="mt-2.5 space-y-2">
                        {pastExams.map((s) => (
                          <div
                            key={s.id}
                            className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500"
                          >
                            <span className="truncate font-medium">{s.name}</span>
                            <span className="shrink-0">{formatDate(s.examDate)}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </section>
            </aside>
          </div>
        </>
      )}

      {modalOpen && (
        <SessionModal
          subjects={subjects}
          initial={editingSession}
          onSave={handleSaveModal}
          onClose={() => {
            setModalOpen(false);
            setEditingSession(null);
          }}
        />
      )}
    </main>
  );
}
