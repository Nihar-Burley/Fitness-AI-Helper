import type { LucideIcon } from "lucide-react";

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-slate-300 px-6 py-12 text-center dark:border-slate-700 gym:border-neutral-700">
      {Icon && <Icon aria-hidden className="size-10 text-slate-400 dark:text-slate-500" />}
      <p className="font-medium text-slate-900 dark:text-white gym:text-white">{title}</p>
      {description && <p className="max-w-sm text-sm text-slate-500 dark:text-slate-400 gym:text-neutral-400">{description}</p>}
      {action}
    </div>
  );
}
