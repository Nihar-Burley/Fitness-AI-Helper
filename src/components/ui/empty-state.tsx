import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-start gap-3 rounded-xl border bg-card px-5 py-6 shadow-card animate-in fade-in-0 duration-200",
        className
      )}
    >
      {Icon && (
        <div className="flex size-12 items-center justify-center rounded-lg bg-primary-soft">
          <Icon aria-hidden className="size-6 text-primary" />
        </div>
      )}
      <p className="font-heading text-[21px] font-semibold leading-tight text-foreground">{title}</p>
      {description && <p className="max-w-prose text-muted-foreground">{description}</p>}
      {action && <div className="mt-1 flex flex-wrap gap-2">{action}</div>}
    </div>
  );
}
