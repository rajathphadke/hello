export default function Loader({ text = "Loading..." }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200/80 bg-white/90 px-6 py-10 text-center shadow-sm">
      <div className="relative flex h-9 w-9 items-center justify-center">
        <span className="absolute inset-0 animate-ping rounded-full bg-indigo-400/25" />
        <span className="h-7 w-7 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
      </div>
      <p className="text-sm font-medium text-slate-600">{text}</p>
    </div>
  );
}
