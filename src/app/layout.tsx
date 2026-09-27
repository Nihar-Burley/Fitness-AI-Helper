import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { Manrope, Outfit } from "next/font/google";
import "./globals.css";
import { ThemeScript } from "@/components/providers/ThemeScript";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { AuthSessionProvider } from "@/components/providers/AuthSessionProvider";
import { AppShell } from "@/components/layout/AppShell";
import { ServiceWorkerRegistration } from "@/components/providers/ServiceWorkerRegistration";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { CommandPalette } from "@/components/command/CommandPalette";
import { MotionProvider } from "@/components/providers/MotionProvider";

// "Soft & friendly" type pairing (see redesign/02-direction.md): Outfit for headings and figures,
// Manrope for body text, buttons and labels. Both self-hosted by next/font (no layout shift).
const fontHeading = Outfit({
  variable: "--font-app-heading",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});
const fontBody = Manrope({
  variable: "--font-app-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: {
    default: "Fitness Gym Companion",
    template: "%s | Fitness Gym Companion",
  },
  description: "See it. Learn it. Lift it. Track it. The fastest visual exercise companion for the gym.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icons/icon.svg",
    apple: "/icons/icon.svg",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Gym Companion",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f6f8" },
    { media: "(prefers-color-scheme: dark)", color: "#0f1115" },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;

  return (
    <html
      lang="en"
      className={`${fontHeading.variable} ${fontBody.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <ThemeScript nonce={nonce} />
      </head>
      <body className="min-h-full flex flex-col">
        <AuthSessionProvider>
          <ThemeProvider>
            <MotionProvider>
              <TooltipProvider>
                <AppShell>{children}</AppShell>
                <CommandPalette />
                <Toaster />
                <ServiceWorkerRegistration />
              </TooltipProvider>
            </MotionProvider>
          </ThemeProvider>
        </AuthSessionProvider>
      </body>
    </html>
  );
}
