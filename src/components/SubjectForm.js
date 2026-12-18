"use client";

import { useState } from "react";
import { addDays, todayStr } from "@/lib/date";
import { IconCheck, IconSparkles } from "@/components/Icons";

const COLORS = [
  { hex: "#4f46e5", name: "Indigo" },
  { hex: "#10b981", name: "Emerald" },
  { hex: "#f59e0b", name: "Amber" },
  { hex: "#e11d48", name: "Rose" },
  { hex: "#8b5cf6", name: "Violet" },
  { hex: "#0ea5e9", name: "Sky" },
  { hex: "#14b8a6", name: "Teal" },
  { hex: "#f97316", name: "Orange" },
];

const SAMPLES = [
  {
    name: "Database Management Systems",
    syllabus:
      "ER Diagrams, Relational Model & Algebra, SQL Joins & Subqueries, Functional Dependencies & Normalization (1NF-BCNF), Transactions & ACID, Concurrency Control & Locking, B+ Trees & Indexing",
    color: "#4f46e5",
  },
  {
    name: "Operating Systems",
    syllabus:
      "CPU Scheduling Algorithms, Process Synchronization & Semaphores, Deadlocks & Banker's Algorithm, Paging & Segmentation, Virtual Memory & Page Replacement, Disk Scheduling & File Systems",
    color: "#10b981",
  },
];

function validate(form) {
  const errors = {};
  if (!form.name.trim()) errors.name = "Subject name is required";
  if (!form.examDate) errors.examDate = "Exam date is required";
  else if (form.examDate <= todayStr()) {
    errors.examDate = "Exam date must be after today";
  }
  if (form.syllabus.trim().length < 20) {
    errors.syllabus = "Add at least 20 characters so AI can split topics cleanly";
  }
  return errors;
}

export default function SubjectForm({ initial, onSubmit, onCancel }) {
  const [form, setForm] = useState(
    initial
      ? {
          name: initial.name,
          examDate: initial.examDate,
          syllabus: initial.syllabus,
          color: initial.color || COLORS[0].hex,
        }
      : { name: "", examDate: "", syllabus: "", color: COLORS[0].hex }
  );
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const minDate = addDays(todayStr(), 1);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  }

  function applySample() {
    const pick = SAMPLES[Math.floor(Math.random() * SAMPLES.length)];
    setForm({
      name: pick.name,
      examDate: addDays(todayStr(), 7),
      syllabus: pick.syllabus,
      color: pick.color,
    });
    setErrors({});
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    const ok = await onSubmit(form);
    setSaving(false);
    if (ok && !initial) {
      setForm({ name: "", examDate: "", syllabus: "", color: COLORS[0].hex });
    }
  }

  const inputCls =
    "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20";

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-200/80 bg-white/95 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(15,23,42,0.08)]"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            {initial ? "Edit subject" : "Add new subject"}
          </h2>
          <p className="text-xs text-slate-500">
            Paste topics for AI schedule generation
          </p>
        </div>
        {!initial && (
          <button
            type="button"
            onClick={applySample}
            className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
          >
            <IconSparkles className="h-3 w-3" />
            <span>Sample</span>
          </button>
        )}
      </div>

      <div className="mt-4 space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-600">
            Subject name
          </label>
          <input
            name="name"
            value={form.name}
            onChange={handleChange}
            placeholder="e.g. Data Structures & Algorithms"
            className={inputCls}
          />
          {errors.name && (
            <p className="mt-1 text-xs font-medium text-rose-600">{errors.name}</p>
          )}
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-600">
            Exam date
          </label>
          <input
            type="date"
            name="examDate"
            min={minDate}
            value={form.examDate}
            onChange={handleChange}
            className={inputCls}
          />
          {errors.examDate && (
            <p className="mt-1 text-xs font-medium text-rose-600">
              {errors.examDate}
            </p>
          )}
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-xs font-semibold text-slate-600">
              Syllabus / Topics
            </label>
            <span className="text-[11px] tabular-nums text-slate-400">
              {form.syllabus.trim().length} chars
            </span>
          </div>
          <textarea
            name="syllabus"
            value={form.syllabus}
            onChange={handleChange}
            rows={5}
            placeholder="Separate topics with commas or line breaks (e.g. Trees, Graphs, Dynamic Programming, Greedy...)"
            className={inputCls}
          />
          {errors.syllabus && (
            <p className="mt-1 text-xs font-medium text-rose-600">
              {errors.syllabus}
            </p>
          )}
        </div>

        <div>
          <label className="mb-2 block text-xs font-semibold text-slate-600">
            Color tag
          </label>
          <div className="flex flex-wrap items-center gap-2">
            {COLORS.map((c) => {
              const selected = form.color === c.hex;
              return (
                <button
                  type="button"
                  key={c.hex}
                  onClick={() => setForm((prev) => ({ ...prev, color: c.hex }))}
                  style={{ backgroundColor: c.hex }}
                  title={c.name}
                  aria-label={`Pick colour ${c.name}`}
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-white transition ${
                    selected
                      ? "scale-110 ring-2 ring-slate-900 ring-offset-2"
                      : "opacity-80 hover:scale-105 hover:opacity-100"
                  }`}
                >
                  {selected && <IconCheck className="h-3.5 w-3.5" />}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex gap-2 pt-1">
          <button
            type="submit"
            disabled={saving}
            className="flex-1 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-50"
          >
            {saving ? "Saving..." : initial ? "Update subject" : "Add subject"}
          </button>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
            >
              Cancel
            </button>
          )}
        </div>
      </div>
    </form>
  );
}
