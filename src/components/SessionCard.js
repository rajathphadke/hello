"use client";

import { formatDate, formatDuration } from "@/lib/date";
import {
  IconCheck,
  IconClock,
  IconEdit,
  IconPlay,
  IconTrash,
  IconUndo,
  IconX,
} from "@/components/Icons";

const STATUS_BADGE = {
  planned: {
    label: "Planned",
    classes: "bg-indigo-50 text-indigo-700 ring-indigo-200/70",
  },
  done: {
    label: "Completed",
    classes: "bg-emerald-50 text-emerald-700 ring-emerald-200/70",
  },
  missed: {
    label: "Missed",
    classes: "bg-amber-50 text-amber-700 ring-amber-200/70",
  },
  rescheduled: {
    label: "Rescheduled",
    classes: "bg-slate-100 text-slate-600 ring-slate-200",
  },
};

export default function SessionCard({
  session,
  subject,
  onStatus,
  onFocus,
  onEdit,
  onDelete,
  isFocused = false,
  showDate = false,
}) {
  const { id, topic, durationMins, status, date } = session;
  const badge = STATUS_BADGE[status] || STATUS_BADGE.planned;
  const color = subject?.color || "#6366f1";

  return (
    <div
      className={`group relative flex flex-col gap-3 rounded-2xl border bg-white/95 p-3.5 shadow-2xs transition sm:flex-row sm:items-center sm:justify-between ${
        isFocused
          ? "border-indigo-400 ring-2 ring-indigo-500/20"
          : status === "done"
            ? "border-slate-200/70 bg-slate-50/60"
            : "border-slate-200/80 hover:border-slate-300 hover:shadow-sm"
      }`}
    >
      <div className="flex min-w-0 items-start gap-3">
        <span
          className="mt-1 h-9 w-1.5 shrink-0 rounded-full"
          style={{ backgroundColor: color }}
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold"
              style={{
                backgroundColor: `${color}15`,
                color,
              }}
            >
              {subject?.name || "Subject"}
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 tabular-nums">
              <IconClock className="h-3.5 w-3.5" />
              {formatDuration(durationMins)}
            </span>
            {showDate && (
              <span className="text-xs text-slate-400">· {formatDate(date)}</span>
            )}
          </div>
          <p
            className={`mt-1 text-sm font-semibold leading-snug ${
              status === "done"
                ? "text-slate-400 line-through"
                : "text-slate-900"
            }`}
          >
            {topic}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pl-4 sm:justify-end sm:pl-0">
        <span
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${badge.classes}`}
        >
          {badge.label}
        </span>

        <div className="flex items-center gap-1">
          {status === "planned" && (
            <>
              {onFocus && (
                <button
                  type="button"
                  onClick={() => onFocus(session)}
                  title="Start focus timer"
                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
                >
                  <IconPlay className="h-3 w-3" />
                  <span>Focus</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onStatus(id, "done")}
                title="Mark done"
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
              >
                <IconCheck className="h-3.5 w-3.5" />
                <span>Done</span>
              </button>
              <button
                type="button"
                onClick={() => onStatus(id, "missed")}
                title="Mark missed"
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-50"
              >
                <IconX className="h-3.5 w-3.5" />
                <span>Missed</span>
              </button>
            </>
          )}

          {(status === "done" || status === "missed") && (
            <button
              type="button"
              onClick={() => onStatus(id, "planned")}
              title="Reset to planned"
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <IconUndo className="h-3.5 w-3.5" />
              <span>Undo</span>
            </button>
          )}

          {onEdit && (
            <button
              type="button"
              onClick={() => onEdit(session)}
              title="Edit session"
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              aria-label="Edit session"
            >
              <IconEdit className="h-3.5 w-3.5" />
            </button>
          )}

          {onDelete && (
            <button
              type="button"
              onClick={() => onDelete(session)}
              title="Delete session"
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
              aria-label="Delete session"
            >
              <IconTrash className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
