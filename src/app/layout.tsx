import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { Archivo } from "next/font/google";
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

// Deliberately not Geist/Inter/Plus Jakarta Sans - Archivo's condensed-adjacent, slightly
// industrial grotesk character (closer to gym signage and plate stenciling than a friendly
// "SaaS" geometric sans) carries the product's identity through its black/bold weights on
// numbers and headlines, while its regular/medium weights stay clean for body text. One
// family, per "Iron & Chalk" - see globals.css for the palette half of that direction.
const fontSans = Archivo({
  variable: "--font-app-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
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
    { media: "(prefers-color-scheme: light)", color: "#fdfdff" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0c16" },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;

  return (
    <html
      lang="en"
      className={`${fontSans.variable} h-full antialiased`}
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
