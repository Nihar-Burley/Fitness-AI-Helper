"use client";

import { useState } from "react";
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerDescription } from "@/components/ui/drawer";
import { useMediaQuery } from "@/lib/hooks/useMediaQuery";
import { NewWorkoutForm } from "./NewWorkoutForm";

const DESCRIPTION = "Name it, then add exercises.";

/** "+" on phone (bottom sheet), "New workout" on desktop (dialog). Both open the same form. */
export function NewWorkoutButton() {
  const [open, setOpen] = useState(false);
  const isDesktop = useMediaQuery("(min-width: 640px)");
  const close = () => setOpen(false);

  return (
    <>
      <Button size="icon" className="rounded-lg sm:hidden" aria-label="New workout" onClick={() => setOpen(true)}>
        <Plus />
      </Button>
      <Button className="hidden sm:inline-flex" onClick={() => setOpen(true)}>
        <Plus /> New workout
      </Button>

      {isDesktop ? (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>New workout</DialogTitle>
              <DialogDescription className="sr-only">{DESCRIPTION}</DialogDescription>
            </DialogHeader>
            <NewWorkoutForm onNavigate={close} />
          </DialogContent>
        </Dialog>
      ) : (
        <Drawer open={open} onOpenChange={setOpen}>
          <DrawerContent>
            <DrawerHeader className="text-left">
              <DrawerTitle>New workout</DrawerTitle>
              <DrawerDescription className="sr-only">{DESCRIPTION}</DrawerDescription>
            </DrawerHeader>
            <div className="overflow-y-auto px-[18px] pb-2">
              <NewWorkoutForm onNavigate={close} />
            </div>
          </DrawerContent>
        </Drawer>
      )}
    </>
  );
}
