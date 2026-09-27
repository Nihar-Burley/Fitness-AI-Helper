import { AlertTriangle } from "lucide-react";

import { Button } from "@/components/ui/button";

export function ErrorState({
  title = "Something went wrong",
  description,
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-xl border bg-card px-5 py-6 shadow-card animate-in fade-in-0 duration-200"
    >
      <div className="flex size-12 items-center justify-center rounded-lg bg-destructive-soft">
        <AlertTriangle aria-hidden className="size-6 text-destructive" />
      </div>
      <p className="font-heading text-[21px] font-semibold leading-tight text-foreground">{title}</p>
      {description && <p className="max-w-prose text-muted-foreground">{description}</p>}
      {onRetry && (
        <Button onClick={onRetry} className="mt-1">
          Try again
        </Button>
      )}
    </div>
  );
}
