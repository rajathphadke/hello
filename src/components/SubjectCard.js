"use client";

import { useState } from "react";
import { daysUntil, formatDate, formatDuration } from "@/lib/date";
import { IconCalendar, IconEdit, IconTrash } from "@/components/Icons";

function extractTopics(syllabus) {
  return String(syllabus || "")
    .split(/[\n,;]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && t.length <= 42);
}

export default function SubjectCard({
  subject,
  sessions = [],
  onEdit,
  onDelete,
  isEditing = false,
}) {
  const { name, examDate, syllabus, color } = subject;
  const [confirmDelete, setConfirmDelete] = useState(false);

  const daysLeft = daysUntil(examDate);
  const activeSessions = sessions.filter((s) => s.status !== "rescheduled");
  const doneSessions = activeSessions.filter((s) => s.status === "done");
  const totalMins = activeSessions.reduce((sum, s) => sum + (s.durationMins || 0), 0);
  const progress = activeSessions.length
    ? Math.round((doneSessions.length / activeSessions.length) * 100)
    : 0;

  const topics = extractTopics(syllabus);

  const countdownBadge =
    daysLeft < 0
      ? { label: "Exam passed", cls: "bg-slate-100 text-slate-500" }
      : daysLeft === 0
        ? { label: "Exam today", cls: "bg-rose-100 text-rose-700" }
        : daysLeft <= 3
          ? { label: `${daysLeft}d left`, cls: "bg-rose-100 text-rose-700" }
          : daysLeft <= 7
            ? { label: `${daysLeft}d left`, cls: "bg-amber-100 text-amber-700" }
            : { label: `${daysLeft}d left`, cls: "bg-emerald-50 text-emerald-700" };

  return (
    <article
      className={`group flex flex-col justify-between rounded-2xl border bg-white/95 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_6px_20px_-12px_rgba(15,23,42,0.08)] transition hover:shadow-md ${
        isEditing
          ? "border-indigo-400 ring-2 ring-indigo-500/20"
          : "border-slate-200/80 hover:border-slate-300"
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="h-3.5 w-3.5 shrink-0 rounded-full ring-2 ring-white shadow-xs"
              style={{ backgroundColor: color }}
            />
            <h3 className="truncate text-base font-bold text-slate-900">
              {name}
            </h3>
          </div>
          <span
            className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums ${countdownBadge.cls}`}
          >
            {countdownBadge.label}
          </span>
        </div>

        <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
          <IconCalendar className="h-3.5 w-3.5 text-slate-400" />
          <span>Exam on {formatDate(examDate)}</span>
        </div>

        {topics.length > 1 ? (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {topics.slice(0, 4).map((topic, idx) => (
              <span
                key={`${topic}-${idx}`}
                className="rounded-lg border border-slate-200/80 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600"
              >
                {topic}
              </span>
            ))}
            {topics.length > 4 && (
              <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
                +{topics.length - 4} more
              </span>
            )}
          </div>
        ) : (
          <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-slate-600">
            {syllabus}
          </p>
        )}
      </div>

      <div className="mt-4 border-t border-slate-100 pt-3.5">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>
            {activeSessions.length
              ? `${doneSessions.length}/${activeSessions.length} sessions · ${formatDuration(totalMins)}`
              : "No sessions scheduled yet"}
          </span>
          {activeSessions.length > 0 && (
            <span className="font-semibold tabular-nums text-slate-700">
              {progress}%
            </span>
          )}
        </div>
        {activeSessions.length > 0 && (
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${progress}%`, backgroundColor: color }}
            />
          </div>
        )}

        <div className="mt-3 flex items-center justify-end gap-2">
          {confirmDelete ? (
            <div className="flex items-center gap-1.5 text-xs">
              <span className="font-medium text-rose-600">Delete subject?</span>
              <button
                type="button"
                onClick={() => onDelete(subject)}
                className="rounded-lg bg-rose-600 px-2.5 py-1 font-semibold text-white hover:bg-rose-700"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="rounded-lg border border-slate-200 px-2.5 py-1 font-medium text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onEdit(subject)}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-700"
              >
                <IconEdit className="h-3.5 w-3.5" />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
              >
                <IconTrash className="h-3.5 w-3.5" />
                <span>Delete</span>
              </button>
            </>
          )}
        </div>
      </div>
    </article>
  );
}
