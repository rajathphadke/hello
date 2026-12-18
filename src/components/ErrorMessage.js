import { IconAlert, IconX } from "@/components/Icons";

export default function ErrorMessage({ message, onClose }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="animate-fade-in flex items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50/90 px-4 py-3 text-sm text-rose-800 shadow-xs"
    >
      <div className="flex items-start gap-2.5">
        <IconAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
        <span className="leading-relaxed">{message}</span>
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss message"
          className="rounded-lg p-1 text-rose-500 transition hover:bg-rose-100 hover:text-rose-700"
        >
          <IconX className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
