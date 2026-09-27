"use client";

import { Toaster as Sonner, type ToasterProps } from "sonner";

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="system"
      className="toaster group"
      position="top-center"
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-inverse group-[.toaster]:text-inverse-foreground group-[.toaster]:border-transparent group-[.toaster]:shadow-pop group-[.toaster]:rounded-2xl group-[.toaster]:font-semibold",
          description: "group-[.toast]:text-inverse-foreground/80",
          actionButton: "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground",
          cancelButton: "group-[.toast]:bg-transparent group-[.toast]:text-inverse-foreground",
          success: "group-[.toaster]:[&_[data-icon]]:!text-success",
          error: "group-[.toaster]:[&_[data-icon]]:!text-destructive",
        },
      }}
      style={
        {
          "--normal-bg": "var(--inverse)",
          "--normal-text": "var(--inverse-foreground)",
          "--normal-border": "transparent",
        } as React.CSSProperties
      }
      {...props}
    />
  );
};

export { Toaster };
