import { Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";

export function Spinner({ label = "Loading", className = "" }: { label?: string; className?: string }) {
  return (
    <div role="status" className={cn("flex items-center justify-center gap-2 py-8", className)}>
      <Loader2 aria-hidden className="size-5 animate-spin text-primary" />
      <span className="text-sm text-muted-foreground">{label}</span>
    </div>
  );
}
