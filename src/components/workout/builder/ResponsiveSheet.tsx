"use client";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { useMediaQuery } from "@/lib/hooks/useMediaQuery";
import { cn } from "@/lib/utils";

/** Bottom sheet on phone (vaul), centred dialog from 640 px up. */
export function ResponsiveSheet({
  open,
  onOpenChange,
  title,
  description,
  headerAction,
  hideTitle = false,
  className,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** Read by screen readers; visually hidden. */
  description: string;
  /** Shown at the right of the title, e.g. "Done · 1 added". */
  headerAction?: React.ReactNode;
  /** Keep the title for screen readers only (the content shows its own heading). */
  hideTitle?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const isDesktop = useMediaQuery("(min-width: 640px)");

  if (isDesktop) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className={cn("flex max-h-[85vh] flex-col gap-3 sm:max-w-lg", className)} showCloseButton={!headerAction}>
          <DialogHeader className={cn("flex-row items-center justify-between gap-3 space-y-0 pr-6", headerAction && "pr-0", hideTitle && "sr-only")}>
            <DialogTitle className="text-xl">{title}</DialogTitle>
            {headerAction}
          </DialogHeader>
          <DialogDescription className="sr-only">{description}</DialogDescription>
          <div className="-mx-6 min-h-0 flex-1 overflow-y-auto px-6">{children}</div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className={cn("max-h-[90dvh]", className)}>
        <DrawerHeader className={cn("flex-row items-center justify-between gap-3 text-left", hideTitle && "sr-only")}>
          <DrawerTitle className="text-xl">{title}</DrawerTitle>
          {headerAction}
        </DrawerHeader>
        <DrawerDescription className="sr-only">{description}</DrawerDescription>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-2">{children}</div>
      </DrawerContent>
    </Drawer>
  );
}
