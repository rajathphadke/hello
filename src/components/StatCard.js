export default function StatCard({
  label,
  value,
  hint,
  icon,
  tone = "indigo",
}) {
  const tones = {
    indigo: {
      value: "text-indigo-600",
      badge: "bg-indigo-50 text-indigo-600 ring-indigo-100",
    },
    rose: {
      value: "text-rose-600",
      badge: "bg-rose-50 text-rose-600 ring-rose-100",
    },
    emerald: {
      value: "text-emerald-600",
      badge: "bg-emerald-50 text-emerald-600 ring-emerald-100",
    },
    amber: {
      value: "text-amber-600",
      badge: "bg-amber-50 text-amber-600 ring-amber-100",
    },
    slate: {
      value: "text-slate-900",
      badge: "bg-slate-100 text-slate-600 ring-slate-200",
    },
  };

  const palette = tones[tone] || tones.indigo;

  return (
    <div className="group rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_6px_20px_-10px_rgba(15,23,42,0.08)] transition hover:border-slate-300/90">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          {label}
        </p>
        {icon && (
          <span
            className={`flex h-7 w-7 items-center justify-center rounded-lg ring-1 ${palette.badge}`}
          >
            {icon}
          </span>
        )}
      </div>
      <p className={`mt-2 text-2xl font-bold tracking-tight tabular-nums sm:text-3xl ${palette.value}`}>
        {value}
      </p>
      {hint && <p className="mt-1 truncate text-xs text-slate-500">{hint}</p>}
    </div>
  );
}
