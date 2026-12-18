"use client";

import { useState } from "react";
import Link from "next/link";
import { usePlanner } from "@/context/PlannerContext";
import { api } from "@/lib/api";
import {
  addDays,
  daysUntil,
  formatDate,
  formatDayHeader,
  formatDuration,
  todayStr,
} from "@/lib/date";
import SessionCard from "@/components/SessionCard";
import SessionModal from "@/components/SessionModal";
import FocusTimer from "@/components/FocusTimer";
import Loader from "@/components/Loader";
import ErrorMessage from "@/components/ErrorMessage";
import {
  IconCalendar,
  IconCheck,
  IconPlus,
  IconSparkles,
  IconUndo,
  IconX,
} from "@/components/Icons";

const STUDY_STYLES = [
  { id: "balanced", label: "Balanced" },
  { id: "urgent", label: "Exam Urgent" },
  { id: "deep", label: "Deep Work" },
  { id: "short", label: "Short Sprints" },
];

export default function PlannerPage() {
  const {
    subjects,
    sessions,
    loading,
    error,
    setError,
    savePlan,
    addSession,
    updateSession,
    deleteSession,
    setSessionStatus,
    activeTimerSession,
    startTimer,
  } = usePlanner();

  const [hoursPerDay, setHoursPerDay] = useState(3);
  const [style, setStyle] = useState("balanced");
  const [focusNote, setFocusNote] = useState("");
  const [generating, setGenerating] = useState(false);
  const [aiError, setAiError] = useState(null);
  const [aiNotice, setAiNotice] = useState(null);

  const [subjectFilter, setSubjectFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [viewMode, setViewMode] = useState("timeline");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingSession, setEditingSession] = useState(null);

  const today = todayStr();
  const tomorrow = addDays(today, 1);

  const upcomingSubjects = subjects.filter((s) => s.examDate > today);
  const upcomingIds = new Set(upcomingSubjects.map((s) => s.id));

  const visible = sessions
    .filter((s) => s.status !== "rescheduled")
    .filter((s) => (subjectFilter === "all" ? true : s.subjectId === subjectFilter))
    .filter((s) => (statusFilter === "all" ? true : s.status === statusFilter))
    .sort((a, b) => a.date.localeCompare(b.date));

  const allVisible = sessions.filter((s) => s.status !== "rescheduled");
  const missedUpcoming = sessions.filter(
    (s) => s.status === "missed" && upcomingIds.has(s.subjectId)
  );
  const missedAll = sessions.filter((s) => s.status === "missed");

  const byDate = visible.reduce((acc, s) => {
    (acc[s.date] ||= []).push(s);
    return acc;
  }, {});

  const examsByDate = subjects.reduce((acc, s) => {
    (acc[s.examDate] ||= []).push(s);
    return acc;
  }, {});

  async function generate(replan) {
    setAiError(null);
    setAiNotice(null);
    setGenerating(true);

    try {
      if (upcomingSubjects.length === 0) {
        throw new Error(
          "Add or update a subject with a future exam date first so AI can build a schedule."
        );
      }

      const topicsWith = (status) =>
        sessions
          .filter((s) => s.status === status && upcomingIds.has(s.subjectId))
          .map((s) => ({ subjectId: s.subjectId, topic: s.topic }));

      const { sessions: plan, model } = await api.generatePlan({
        subjects: upcomingSubjects,
        today,
        hoursPerDay,
        doneTopics: topicsWith("done"),
        missedTopics: replan ? topicsWith("missed") : [],
        style,
        focusNote: focusNote.trim(),
      });

      const rescheduleIds = replan ? missedUpcoming.map((s) => s.id) : [];
      const saved = await savePlan(plan, rescheduleIds);

      if (saved) {
        const dayCount = new Set(plan.map((s) => s.date)).size;
        setAiNotice(
          `Scheduled ${plan.length} study session${plan.length === 1 ? "" : "s"} across ${dayCount} day${dayCount === 1 ? "" : "s"}${model ? ` using ${model}` : ""}.`
        );
      }
    } catch (err) {
      setAiError(err?.response?.data?.error || err?.message || "Could not generate plan");
    } finally {
      setGenerating(false);
    }
  }

  async function handleSaveModal(payload) {
    if (editingSession) {
      return Boolean(await updateSession(editingSession.id, payload));
    }
    return Boolean(await addSession(payload));
  }

  if (loading) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Loader text="Loading your study planner..." />
      </main>
    );
  }

  const dailyCapMins = hoursPerDay * 60;

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            AI Schedule Studio
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Study Planner
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Generate, customize, and adapt your daily study schedule around exams.
          </p>
        </div>

        {subjects.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setEditingSession(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 self-start rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50 sm:self-auto"
          >
            <IconPlus className="h-4 w-4" />
            <span>Add manual session</span>
          </button>
        )}
      </header>

      <ErrorMessage message={error} onClose={() => setError(null)} />
      <ErrorMessage message={aiError} onClose={() => setAiError(null)} />

      {aiNotice && (
        <div
          role="status"
          className="animate-fade-in flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/90 px-4 py-3 text-sm text-emerald-800"
        >
          <div className="flex items-center gap-2">
            <IconCheck className="h-4 w-4 shrink-0 text-emerald-600" />
            <span className="font-medium">{aiNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setAiNotice(null)}
            className="rounded-lg p-1 text-emerald-600 hover:bg-emerald-100"
            aria-label="Dismiss notice"
          >
            <IconX className="h-4 w-4" />
          </button>
        </div>
      )}

      <FocusTimer />

      {subjects.length === 0 ? (
        <section className="rounded-3xl border border-dashed border-slate-300 bg-white/90 p-10 text-center">
          <p className="text-base font-semibold text-slate-800">
            No subjects configured yet
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Add at least one subject with an exam date and syllabus so Gemini AI
            can build your schedule.
          </p>
          <Link
            href="/subjects"
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <span>Go to Subjects</span>
          </Link>
        </section>
      ) : (
        <>
          {/* AI Generator Controls */}
          <section className="rounded-2xl border border-slate-200/80 bg-white/95 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(15,23,42,0.08)]">
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-end">
              {/* Hours per day */}
              <div className="lg:col-span-4">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="hours-slider"
                    className="text-xs font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Daily study budget
                  </label>
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold tabular-nums text-indigo-700">
                    {hoursPerDay}h / day ({dailyCapMins}m)
                  </span>
                </div>

                <div className="mt-2.5 flex items-center gap-3">
                  <input
                    id="hours-slider"
                    type="range"
                    min={1}
                    max={12}
                    value={hoursPerDay}
                    onChange={(e) => setHoursPerDay(Number(e.target.value))}
                    className="h-2 flex-1 cursor-pointer accent-indigo-600"
                  />
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={hoursPerDay}
                    onChange={(e) =>
                      setHoursPerDay(
                        Math.min(12, Math.max(1, Number(e.target.value) || 1))
                      )
                    }
                    aria-label="Study hours per day"
                    className="w-16 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-center text-sm font-semibold tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Strategy */}
              <div className="lg:col-span-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Scheduling style
                </p>
                <div className="mt-2 grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap">
                  {STUDY_STYLES.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setStyle(item.id)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                        style === item.id
                          ? "bg-slate-900 text-white shadow-2xs"
                          : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Generate buttons */}
              <div className="flex flex-wrap items-center gap-2.5 lg:col-span-4 lg:justify-end">
                <button
                  type="button"
                  onClick={() => generate(false)}
                  disabled={generating || upcomingSubjects.length === 0}
                  className="inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-500/20 transition hover:from-indigo-700 hover:to-violet-700 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-initial"
                >
                  <IconSparkles className="h-4 w-4 shrink-0" />
                  <span>
                    {generating
                      ? "Generating..."
                      : allVisible.length > 0
                        ? "Regenerate plan"
                        : "Generate AI plan"}
                  </span>
                </button>

                {missedUpcoming.length > 0 && (
                  <button
                    type="button"
                    onClick={() => generate(true)}
                    disabled={generating}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-amber-600 disabled:opacity-50 sm:flex-initial"
                  >
                    <IconUndo className="h-4 w-4 shrink-0" />
                    <span>Re-plan {missedUpcoming.length} missed</span>
                  </button>
                )}
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-3.5 sm:flex-row sm:items-center sm:justify-between">
              <input
                type="text"
                value={focusNote}
                onChange={(e) => setFocusNote(e.target.value)}
                placeholder="Optional AI note (e.g. Prioritize weak topics first, lighter schedule on Sunday)..."
                maxLength={240}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-xs text-slate-800 placeholder-slate-400 transition focus:border-indigo-500 focus:bg-white focus:outline-none"
              />
              {upcomingSubjects.length === 0 && (
                <p className="shrink-0 text-xs font-medium text-amber-700">
                  All subjects have past exam dates —{" "}
                  <Link href="/subjects" className="underline">
                    update an exam date
                  </Link>{" "}
                  to generate a new AI plan.
                </p>
              )}
              {missedAll.length > 0 && missedUpcoming.length === 0 && (
                <p className="shrink-0 text-xs text-slate-500">
                  Missed sessions belong to past exams.
                </p>
              )}
            </div>
          </section>

          {/* Loading skeleton */}
          {generating && (
            <div className="space-y-3">
              <Loader text="Gemini AI is organizing topics, balancing daily hours, and reserving revision blocks..." />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="h-20 animate-pulse rounded-2xl border border-slate-200/70 bg-white/80"
                  />
                ))}
              </div>
            </div>
          )}

          {/* Filter & View Controls */}
          {!generating && allVisible.length > 0 && (
            <section className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white/80 px-4 py-3 sm:flex-row sm:items-center">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSubjectFilter("all")}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    subjectFilter === "all"
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  All subjects
                </button>
                {subjects.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSubjectFilter(s.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition ${
                      subjectFilter === s.id
                        ? "bg-slate-900 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: s.color }}
                    />
                    <span>{s.name}</span>
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex rounded-xl bg-slate-100 p-0.5 text-xs font-medium">
                  {["all", "planned", "done", "missed"].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`rounded-lg px-2.5 py-1 capitalize transition ${
                        statusFilter === st
                          ? "bg-white text-slate-900 shadow-2xs"
                          : "text-slate-500 hover:text-slate-900"
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>

                <div className="flex rounded-xl bg-slate-100 p-0.5 text-xs font-medium">
                  {[
                    { id: "timeline", label: "Timeline" },
                    { id: "grid", label: "Board" },
                  ].map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setViewMode(v.id)}
                      className={`rounded-lg px-2.5 py-1 transition ${
                        viewMode === v.id
                          ? "bg-indigo-600 text-white shadow-2xs"
                          : "text-slate-500 hover:text-slate-900"
                      }`}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>
              </div>
            </section>
          )}

          {!generating && visible.length === 0 && (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white/85 p-10 text-center">
              <p className="text-sm font-semibold text-slate-700">
                {allVisible.length === 0
                  ? "No study sessions scheduled yet."
                  : "No sessions match the selected filters."}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {allVisible.length === 0
                  ? "Click “Generate AI plan” above or add a manual session."
                  : "Try resetting your subject or status filter."}
              </p>
            </div>
          )}

          {!generating && visible.length > 0 && viewMode === "timeline" && (
            <div className="space-y-6">
              {Object.entries(byDate).map(([date, list]) => {
                const dayMins = list.reduce(
                  (sum, s) => sum + (s.durationMins || 0),
                  0
                );
                const loadPct = Math.min(
                  100,
                  Math.round((dayMins / dailyCapMins) * 100)
                );
                const dayExams = examsByDate[date] || [];
                const diff = daysUntil(date);

                return (
                  <section
                    key={date}
                    className="rounded-2xl border border-slate-200/80 bg-white/90 p-4 shadow-2xs sm:p-5"
                  >
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <IconCalendar className="h-4 w-4 text-indigo-500" />
                        <h2 className="text-sm font-bold text-slate-900">
                          {formatDayHeader(date)}
                        </h2>
                        {date === today && (
                          <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                            Today
                          </span>
                        )}
                        {date === tomorrow && (
                          <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-sky-700">
                            Tomorrow
                          </span>
                        )}
                        {diff < 0 && (
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                            Past
                          </span>
                        )}
                        {dayExams.map((ex) => (
                          <span
                            key={ex.id}
                            className="rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700 ring-1 ring-rose-200"
                          >
                            Exam: {ex.name}
                          </span>
                        ))}
                      </div>

                      <div className="flex items-center gap-2.5">
                        <span className="text-xs font-medium tabular-nums text-slate-500">
                          {formatDuration(dayMins)} / {hoursPerDay}h
                        </span>
                        <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full ${
                              dayMins > dailyCapMins
                                ? "bg-amber-500"
                                : "bg-indigo-500"
                            }`}
                            style={{ width: `${loadPct}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      {list.map((session) => (
                        <SessionCard
                          key={session.id}
                          session={session}
                          subject={subjects.find(
                            (s) => s.id === session.subjectId
                          )}
                          onStatus={setSessionStatus}
                          onFocus={startTimer}
                          onEdit={(s) => {
                            setEditingSession(s);
                            setModalOpen(true);
                          }}
                          onDelete={(s) => deleteSession(s.id)}
                          isFocused={activeTimerSession?.id === session.id}
                        />
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
          )}

          {!generating && visible.length > 0 && viewMode === "grid" && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {Object.entries(byDate).map(([date, list]) => {
                const dayMins = list.reduce(
                  (sum, s) => sum + (s.durationMins || 0),
                  0
                );
                return (
                  <section
                    key={date}
                    className="flex flex-col rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-2xs"
                  >
                    <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2.5">
                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          {formatDayHeader(date)}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {formatDate(date)}
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums ${
                          date === today
                            ? "bg-indigo-600 text-white"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {formatDuration(dayMins)}
                      </span>
                    </div>

                    <div className="space-y-2">
                      {list.map((session) => {
                        const subj = subjects.find(
                          (s) => s.id === session.subjectId
                        );
                        return (
                          <div
                            key={session.id}
                            className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3"
                            style={{
                              borderLeftWidth: "3px",
                              borderLeftColor: subj?.color || "#6366f1",
                            }}
                          >
                            <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                              <span className="truncate font-semibold text-slate-700">
                                {subj?.name || "Subject"}
                              </span>
                              <span className="tabular-nums">
                                {formatDuration(session.durationMins)}
                              </span>
                            </div>
                            <p
                              className={`mt-1 text-xs font-semibold ${
                                session.status === "done"
                                  ? "text-slate-400 line-through"
                                  : "text-slate-900"
                              }`}
                            >
                              {session.topic}
                            </p>
                            <div className="mt-2 flex items-center justify-between">
                              <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                                {session.status}
                              </span>
                              <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                                {session.status === "planned" ? (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setSessionStatus(session.id, "done")
                                      }
                                      className="text-emerald-600 hover:underline"
                                    >
                                      Done
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setSessionStatus(session.id, "missed")
                                      }
                                      className="text-rose-600 hover:underline"
                                    >
                                      Missed
                                    </button>
                                  </>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setSessionStatus(session.id, "planned")
                                    }
                                    className="text-slate-500 hover:underline"
                                  >
                                    Undo
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>
          )}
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
