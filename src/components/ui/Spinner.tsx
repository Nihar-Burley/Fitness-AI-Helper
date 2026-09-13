import { Loader2 } from "lucide-react";

export function Spinner({ label = "Loading", className = "" }: { label?: string; className?: string }) {
  return (
    <div role="status" className={`flex items-center justify-center gap-2 py-8 ${className}`}>
      <Loader2 aria-hidden className="size-5 animate-spin text-orange-600 dark:text-orange-400" />
      <span className="text-sm text-slate-500 dark:text-slate-400">{label}</span>
    </div>
  );
}
