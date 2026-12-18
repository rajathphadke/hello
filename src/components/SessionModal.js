"use client";

import { useState } from "react";
import { todayStr } from "@/lib/date";
import { IconX } from "@/components/Icons";

export default function SessionModal({
  subjects,
  initial,
  onSave,
  onClose,
}) {
  const [form, setForm] = useState({
    subjectId: initial?.subjectId || subjects[0]?.id || "",
    topic: initial?.topic || "",
    date: initial?.date || todayStr(),
    durationMins: initial?.durationMins || 60,
    status: initial?.status || "planned",
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.subjectId) return setError("Please pick a subject.");
    if (!form.topic.trim()) return setError("Please enter a study topic.");
    if (!form.date) return setError("Please pick a date.");

    setError("");
    setSaving(true);
    const ok = await onSave({
      ...form,
      topic: form.topic.trim(),
      durationMins: Math.min(360, Math.max(15, Number(form.durationMins) || 60)),
    });
    setSaving(false);
    if (ok) onClose();
  }

  const inputCls =
    "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="animate-fade-in w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            {initial ? "Edit study session" : "Add study session"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close dialog"
          >
            <IconX className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {error}
            </p>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600">
              Subject
            </label>
            <select
              value={form.subjectId}
              onChange={(e) =>
                setForm((p) => ({ ...p, subjectId: e.target.value }))
              }
              className={inputCls}
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600">
              Topic or Goal
            </label>
            <input
              type="text"
              value={form.topic}
              onChange={(e) => setForm((p) => ({ ...p, topic: e.target.value }))}
              placeholder="e.g. Normalization & BCNF practice"
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                Date
              </label>
              <input
                type="date"
                value={form.date}
                onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
                className={inputCls}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                Duration (mins)
              </label>
              <input
                type="number"
                min={15}
                max={360}
                step={15}
                value={form.durationMins}
                onChange={(e) =>
                  setForm((p) => ({ ...p, durationMins: Number(e.target.value) }))
                }
                className={inputCls}
              />
            </div>
          </div>

          {initial && (
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                Status
              </label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm((p) => ({ ...p, status: e.target.value }))
                }
                className={inputCls}
              >
                <option value="planned">Planned</option>
                <option value="done">Completed</option>
                <option value="missed">Missed</option>
              </select>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-50"
            >
              {saving ? "Saving..." : initial ? "Save changes" : "Add session"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
