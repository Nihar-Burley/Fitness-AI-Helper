import type { Metadata } from "next";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { EquipmentProfileForm } from "@/components/profile/EquipmentProfileForm";
import { PreferencesForm } from "@/components/profile/PreferencesForm";
import { SignOutButton } from "@/components/profile/SignOutButton";
import { AccountDangerZone } from "@/components/profile/AccountDangerZone";
import { SyncStatusBadge } from "@/components/offline/SyncStatusBadge";
import Link from "next/link";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

function initials(name?: string | null, email?: string | null) {
  if (name) {
    const parts = name.trim().split(/\s+/);
    return (parts[0]?.[0] ?? "").concat(parts[1]?.[0] ?? "").toUpperCase() || "U";
  }
  return email?.[0]?.toUpperCase() ?? "U";
}

export const metadata: Metadata = {
  title: "Profile",
  robots: { index: false, follow: false },
};

export default async function ProfilePage() {
  const session = await auth();
  const userId = session!.user.id;

  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { name: true, email: true, availableEquipment: true, unitPreference: true },
  });

  return (
    <div className="mx-auto max-w-md">
      <h1 className="mb-5 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Profile</h1>

      <Card className="mb-6 flex-row items-center gap-3 p-4">
        <Avatar className="size-12 border border-border">
          <AvatarFallback className="text-sm">{initials(user.name, user.email)}</AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="truncate font-semibold text-foreground">{user.name}</p>
          <p className="truncate text-sm text-muted-foreground">{user.email}</p>
        </div>
      </Card>

      <section className="mb-6">
        <h2 className="mb-2 text-lg font-semibold text-foreground">My Equipment</h2>
        <EquipmentProfileForm initial={user.availableEquipment} />
      </section>

      <Separator className="mb-6" />

      <section className="mb-6">
        <h2 className="mb-2 text-lg font-semibold text-foreground">Preferences</h2>
        <PreferencesForm initialUnit={user.unitPreference} />
      </section>

      <Separator className="mb-6" />

      <section className="mb-6">
        <h2 className="mb-2 text-lg font-semibold text-foreground">Offline/Sync status</h2>
        <SyncStatusBadge />
      </section>

      <section className="mb-6">
        <h2 className="mb-2 text-lg font-semibold text-foreground">About</h2>
        <Link href="/about" className="text-sm text-primary hover:underline">
          About &amp; Credits
        </Link>
      </section>

      <SignOutButton />

      <Separator className="my-6" />

      <AccountDangerZone />
    </div>
  );
}
